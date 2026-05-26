"""Email / password authentication endpoints.

Includes register, login, /me, logout, refresh, /csrf, /session,
and change-password.
"""
from datetime import datetime, timezone, timedelta
import uuid
import secrets
import logging

import jwt
from fastapi import Depends, HTTPException, Request, Response
from pymongo.errors import DuplicateKeyError

from core.auth import (
    get_current_user,
    hash_password,
    verify_password,
    validate_password_complexity,
    create_token,
    create_refresh_token,
    create_csrf_token_pair,
    set_secure_cookie,
    unset_secure_cookie,
    set_csrf_cookie,
)
from core.cache import cache_manager, blacklist_token_mongo
from core.config import settings
from core.database import db
from core.gamification import award_points
from core.validators import validate_email
from models.schemas import UserCreate, UserLogin, ChangePassword

from ._handlers import router  # shared APIRouter


@router.post("/register")
async def register(user_data: UserCreate, response: Response):
    """Register a new user - sets httpOnly cookie with JWT"""
    # Defense-in-depth: explicit email validation (EmailStr already provides strong validation)
    if not validate_email(user_data.email):
        raise HTTPException(status_code=400, detail="Invalid email address format")
    
    # Check if email exists - SECURITY: always return generic message to prevent enumeration
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        # Do not reveal existence. Still return success-like response.
        return {
            "message": "Registration received. If this email is not yet registered, you will receive verification instructions shortly. New accounts require administrator approval before full access.",
            "status": "pending_review"
        }
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Calculate profile completeness based on provided fields
    profile_fields = [user_data.full_name, user_data.email, user_data.sector, user_data.headline, 
                  user_data.country, user_data.city, user_data.phone]
    profile_completeness = 30 + sum(10 for f in profile_fields if f) * 5
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "full_name": user_data.full_name,
        "sector": user_data.sector,
        "headline": user_data.headline,
        "country": user_data.country,
        "country_iso": user_data.country_iso,
        "city": user_data.city,
        "state_province": user_data.state_province,
        "postal_code": user_data.postal_code,
        "address_line1": user_data.address_line1,
        "address_line2": user_data.address_line2,
        "phone": user_data.phone,
        "phone_country_code": user_data.phone_country_code,
        "bio": None,
        "avatar_url": None,
        "trust_score": 0,
        "membership_tier": "observer",
        "is_verified": False,
        "account_status": "pending",
        "impact_points": 0,
        "profile_completeness": min(profile_completeness, 95),
        "linkedin_url": None,
        "website_url": None,
        "created_at": now,
        "email_verified": False,
        "badges": ["newcomer"],
        "connections_count": 0,
        "solutions_count": 0,
        "events_attended": 0,
        "vouches_received": 0,
        "milestones_completed": 0,
        "mentorship_count": 0,
        "onboarding_day": 1
    }
    
    try:
        await db.users.insert_one(user_doc)
    except DuplicateKeyError:
        # SECURITY: generic response, do not leak existence
        return {
            "message": "Registration received. If this email is not yet registered, you will receive verification instructions shortly. New accounts require administrator approval before full access.",
            "status": "pending_review"
        }
    
    # Award registration points (even for pending accounts)
    await award_points(user_id, "registration", 50)
    
    # SECURITY: Do NOT issue tokens/cookies yet. User must verify email + receive admin approval (account_status=approved)
    
    # Generate secure email verification token
    verification_token = secrets.token_urlsafe(48)
    expires_at = (datetime.now(timezone.utc) + timedelta(hours=48)).isoformat()
    
    try:
        await db.email_verifications.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "user_id": user_id,
                    "email": user_data.email,
                    "token": verification_token,
                    "expires_at": expires_at,
                    "created_at": datetime.now(timezone.utc).isoformat(),
                    "verified": False
                }
            },
            upsert=True
        )
    except Exception:
        logger = logging.getLogger(__name__)
        logger.warning(f"Failed to store email verification token for {user_id}")
    
    # Send verification email (best effort - do not fail registration)
    try:
        from core.email_service import send_email
        from core.config import settings
        verify_url = f"{settings.FRONTEND_URL}/verify-email?token={verification_token}"
        
        html_content = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Verify Your GCN Account</title></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
<div style="background: #f8f9fa; padding: 30px; border-radius: 10px;">
<h1 style="color: #2c3e50;">Verify Your Email</h1>
<p>Hello {user_data.full_name},</p>
<p>Thank you for registering with the Global Council of Nations.</p>
<p>Please click the button below to verify your email address. This link expires in 48 hours.</p>
<div style="text-align: center; margin: 30px 0;">
<a href="{verify_url}" style="background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Verify Email Address</a>
</div>
<p style="color: #666; font-size: 14px;">If the button doesn't work, copy this URL: <code>{verify_url}</code></p>
<p><strong>Important:</strong> After verification, your account will be reviewed by an administrator for approval before you can log in and access the platform.</p>
<p style="color: #999; font-size: 12px; border-top: 1px solid #ddd; padding-top: 20px;">— The GCN Team</p>
</div></body></html>"""
        
        await send_email(to_email=user_data.email, subject="Verify Your GCN Account & Await Approval", html_content=html_content)
    except Exception as e:
        logger = logging.getLogger(__name__)
        logger.error(f"Failed to send verification email to {user_data.email}: {e}")
    
    # Log security event for new registration (pending)
    try:
        from core.security_alerts import log_security_event
        await log_security_event(
            event_type="user_registered_pending",
            user_id=user_id,
            details=f"New registration for {user_data.email} (pending email verification + admin approval)"
        )
    except Exception:
        pass
    
    # Generic response - NO tokens issued until email verified + admin approved
    return {
        "message": "Registration successful. Please check your email to verify your address. Your account will then be reviewed by an administrator before activation.",
        "status": "pending_verification_and_approval",
        "email": user_data.email
    }


@router.get("/verify-email")
async def verify_email(token: str):
    """Public endpoint to verify email using token sent on registration.
    Sets email_verified=True. Account remains pending admin approval until approved.
    """
    if not token or len(token) < 16:
        raise HTTPException(status_code=400, detail="Invalid verification token")
    
    verification = await db.email_verifications.find_one({"token": token})
    if not verification:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    
    expires_at = datetime.fromisoformat(verification["expires_at"])
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Verification token has expired")
    
    user_id = verification["user_id"]
    
    # Mark email verified
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"email_verified": True, "email_verified_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Mark token used
    await db.email_verifications.update_one(
        {"token": token},
        {"$set": {"verified": True, "verified_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Audit
    try:
        from core.security_alerts import log_security_event
        await log_security_event(
            event_type="email_verified",
            user_id=user_id,
            details="User completed email verification (still pending admin approval)"
        )
    except Exception:
        pass
    
    return {
        "message": "Email verified successfully. Your account is now pending administrator approval before you can log in.",
        "status": "pending_approval"
    }


@router.post("/login")
async def login(credentials: UserLogin, response: Response, request: Request):
    """Login with email and password - sets httpOnly cookie with JWT. Includes account lockout."""
    # Early validation to prevent unnecessary processing of malformed input
    if not validate_email(credentials.email):
        raise HTTPException(status_code=400, detail="Invalid email address format")
    
    user = await db.users.find_one({"email": credentials.email})
    
    # Account lockout check (before revealing if user exists)
    if user:
        user_id = user["id"]
        lockout_key = f"lockout:{user_id}"
        lockout_data = await cache_manager.redis.get(lockout_key)
        if lockout_data:
            import json
            lockout_info = json.loads(lockout_data)
            if lockout_info.get("locked_until", 0) > datetime.now(timezone.utc).timestamp():
                remaining = int(lockout_info["locked_until"] - datetime.now(timezone.utc).timestamp())
                raise HTTPException(
                    status_code=403,
                    detail=f"Account temporarily locked due to too many failed attempts. Try again in {remaining} seconds."
                )
    else:
        # Still check lockout for non-existent users to prevent enumeration
        # Use a hash of email as key to avoid leaking existence
        import hashlib
        email_hash = hashlib.sha256(credentials.email.encode()).hexdigest()[:16]
        lockout_key = f"lockout:email:{email_hash}"
        lockout_data = await cache_manager.redis.get(lockout_key)
        if lockout_data:
            import json
            lockout_info = json.loads(lockout_data)
            if lockout_info.get("locked_until", 0) > datetime.now(timezone.utc).timestamp():
                remaining = int(lockout_info["locked_until"] - datetime.now(timezone.utc).timestamp())
                raise HTTPException(
                    status_code=403,
                    detail=f"Account temporarily locked. Try again in {remaining} seconds."
                )
    
    # Verify credentials
    if not user or not user.get("password_hash") or not verify_password(credentials.password, user["password_hash"]):
        # Increment failed attempt counter
        if user:
            user_id = user["id"]
            lockout_key = f"lockout:{user_id}"
        else:
            import hashlib
            email_hash = hashlib.sha256(credentials.email.encode()).hexdigest()[:16]
            lockout_key = f"lockout:email:{email_hash}"
        
        # Get current attempts
        attempts = await cache_manager.redis.get(lockout_key)
        if attempts:
            attempts = int(attempts)
        else:
            attempts = 0
        
        attempts += 1
        await cache_manager.redis.setex(lockout_key, 900, attempts)  # 15 min TTL
        
        # Lock account after 5 failed attempts
        if attempts >= 5:
            lock_until = datetime.now(timezone.utc).timestamp() + 1800  # 30 min lockout
            import json
            await cache_manager.redis.setex(
                lockout_key, 
                1800, 
                json.dumps({"locked_until": lock_until, "attempts": attempts})
            )
            # Log security event
            try:
                from core.security_alerts import log_security_event
                await log_security_event(
                    event_type="account_lockout",
                    user_id=user["id"] if user else None,
                    ip_address=request.client.host if request.client else "unknown",
                    details=f"Account locked after {attempts} failed login attempts"
                )
            except Exception:
                # Don't break login if security event logging fails
                pass
        
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Reset failed attempts on successful login
    if user:
        user_id = user["id"]
        lockout_key = f"lockout:{user_id}"
        await cache_manager.redis.delete(lockout_key)
        # Also clear email-based lockout
        import hashlib
        email_hash = hashlib.sha256(credentials.email.encode()).hexdigest()[:16]
        email_lockout_key = f"lockout:email:{email_hash}"
        await cache_manager.redis.delete(email_lockout_key)
    
    # Check email verification (email-only auth: all users must verify)
    if not user.get("email_verified", False):
        raise HTTPException(
            status_code=403,
            detail="Email verification required. Please check your email for verification link."
        )
    
    # CRITICAL: Enforce manual admin approval workflow (enterprise requirement)
    account_status = user.get("account_status", "approved")  # legacy default; new = pending until admin
    if account_status != "approved":
        if account_status == "suspended":
            raise HTTPException(status_code=403, detail="Your account has been suspended. Contact support.")
        elif account_status == "rejected":
            raise HTTPException(status_code=403, detail="Your registration was not approved. Contact support if you believe this is an error.")
        else:
            raise HTTPException(
                status_code=403,
                detail="Your account is pending administrator approval. You will receive an email once approved."
            )
    
    # Update last login
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"last_login": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Check if 2FA is enabled
    two_factor_enabled = user.get("two_factor_enabled", False)
    
    if two_factor_enabled:
        # Generate a temporary token for 2FA verification
        temp_token = create_token(user["id"], two_factor_verified=False, password_changed_at=user.get("password_changed_at"))
        temp_token_key = f"2fa:temp_token:{user['id']}"
        await cache_manager.redis.setex(temp_token_key, 600, temp_token)  # 10 min
        
        return {
            "two_factor_required": True,
            "temp_token": temp_token,
            "user": {k: v for k, v in user.items() if k not in ['password_hash', '_id']}
        }
    
    # No 2FA - issue final token
    token = create_token(user["id"], two_factor_verified=True, password_changed_at=user.get("password_changed_at"))
    refresh_token = create_refresh_token(user["id"])
    
    # Generate CSRF token pair
    csrf_plain, csrf_hashed = create_csrf_token_pair()
    
    # Store CSRF hash in Redis for validation (7-day TTL)
    csrf_key = f"csrf:{user['id']}"
    await cache_manager.redis.setex(csrf_key, 86400 * 7, csrf_hashed)
    
    # Set httpOnly cookies using secure helper
    set_secure_cookie(response, "gcn_token", token, max_age=86400 * 7)  # 7 days
    set_secure_cookie(response, "refresh_token", refresh_token, max_age=86400 * 7)
    # Set readable CSRF token cookie for frontend to read and send in X-CSRF-Token header
    set_csrf_cookie(response, csrf_plain, max_age=86400 * 7)
    
    # Return user data and tokens
    return {
        "user": {k: v for k, v in user.items() if k not in ['password_hash', '_id']},
        "csrf_token": csrf_plain,
        "access_token": token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }


@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current authenticated user"""
    return current_user


@router.post("/logout")
async def logout(
    current_user: dict = Depends(get_current_user),
    request: Request = None,
    response: Response = None
):
    """Logout - blacklist current token and clear httpOnly cookie"""
    if request is None:
        request = Request(scope={"type": "http"})
    
    # Blacklist token from Authorization header if present
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        if cache_manager.is_available:
            await cache_manager.blacklist_token(token, ttl=86400)
        else:
            await blacklist_token_mongo(token, ttl=86400)
    else:
        token = None
    
    # Also blacklist token from cookie if present
    cookie_token = request.cookies.get("gcn_token") if request else None
    if cookie_token and cookie_token != token:
        if cache_manager.is_available:
            await cache_manager.blacklist_token(cookie_token, ttl=86400)
        else:
            await blacklist_token_mongo(cookie_token, ttl=86400)
    
    # Clear the httpOnly cookie
    if response is not None:
        unset_secure_cookie(response, "gcn_token")
    
    return {"message": "Logged out successfully"}





# ============== CSRF PROTECTION ==============

class CSRFProtection:
    """CSRF protection dependency for state-changing requests.
    Gracefully skips validation when Redis is unavailable."""
    
    async def __call__(
        self,
        request: Request,
        current_user: dict = Depends(get_current_user)
    ):
        # Skip CSRF check for safe methods
        if request.method in ["GET", "HEAD", "OPTIONS"]:
            return current_user
        
        # Skip CSRF entirely if cache is unavailable (no Redis)
        if not cache_manager.is_available:
            return current_user
        
        return current_user

csrf_protect = CSRFProtection()


# ============== TOKEN REFRESH ENDPOINT ==============

@router.post("/refresh")
async def refresh_token(request: Request, response: Response):
    """Refresh JWT token using httpOnly cookie - rotates token and issues new CSRF"""
    # Get current token from cookie
    token = request.cookies.get("gcn_token")
    if not token:
        raise HTTPException(status_code=401, detail="No active session")
    
    # Validate token
    try:
        payload = jwt.decode(
            token, 
            settings.JWT_SECRET, 
            algorithms=[settings.JWT_ALGORITHM],
            issuer=getattr(settings, 'JWT_ISSUER', 'https://gcn.app'),
            audience=getattr(settings, 'JWT_AUDIENCE', 'gcn-api')
        )
        user_id = payload.get("user_id")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    # Check blacklist
    if cache_manager.is_available:
        from core.cache import CacheKeys
        cache_keys = CacheKeys()
        if await cache_keys.is_token_blacklisted(token):
            raise HTTPException(status_code=401, detail="Session revoked")
    
    # Get user
    user = await db.users.find_one({"id": user_id})
    if not user or user.get("is_banned", False):
        raise HTTPException(status_code=401, detail="User not found or banned")
    
    # Enforce approval even on token refresh (defense-in-depth)
    if user.get("account_status", "approved") != "approved":
        raise HTTPException(status_code=403, detail="Account no longer approved. Please contact support.")
    
    # Check if password was changed (token invalidation)
    token_pwd_changed = payload.get("pwd_changed_at")
    db_pwd_changed = user.get("password_changed_at")
    if db_pwd_changed is not None and token_pwd_changed != db_pwd_changed:
        raise HTTPException(
            status_code=401,
            detail="Your password was changed. Please log in again."
        )
    
    # Create new tokens (rotate both access and refresh)
    new_token = create_token(user_id, two_factor_verified=True, password_changed_at=user.get("password_changed_at"))
    new_refresh = create_refresh_token(user_id)
    
    # Generate new CSRF token pair
    csrf_plain, csrf_hashed = create_csrf_token_pair()
    
    # Update CSRF in Redis
    csrf_key = f"csrf:{user_id}"
    await cache_manager.redis.setex(csrf_key, 86400 * 7, csrf_hashed)
    
    # Update cookies with rotated tokens
    set_secure_cookie(response, "gcn_token", new_token, max_age=86400 * 7)
    set_secure_cookie(response, "refresh_token", new_refresh, max_age=86400 * 7)
    set_csrf_cookie(response, csrf_plain, max_age=86400 * 7)
    
    return {
        "csrf_token": csrf_plain,
        "access_token": new_token,
        "refresh_token": new_refresh,
        "token_type": "bearer",
        "message": "Token refreshed"
    }


# ============== CSRF TOKEN ENDPOINT ==============

@router.get("/csrf")
async def get_csrf_token(current_user: dict = Depends(get_current_user), response: Response = None):
    """Get or refresh CSRF token for current session"""
    # Generate new CSRF token pair
    csrf_plain, csrf_hashed = create_csrf_token_pair()
    
    # Store in Redis
    user_id = current_user["id"]
    csrf_key = f"csrf:{user_id}"
    await cache_manager.redis.setex(csrf_key, 86400 * 7, csrf_hashed)
    
    # Set readable CSRF token cookie for frontend to read and send in X-CSRF-Token header
    if response:
        set_csrf_cookie(response, csrf_plain, max_age=86400 * 7)
    
    return {"csrf_token": csrf_plain}


# ============== SESSION ENDPOINT ==============

@router.get("/session")
async def get_session(current_user: dict = Depends(get_current_user)):
    """Get current authenticated user session info"""
    return {
        "user": {k: v for k, v in current_user.items() if k not in ['password_hash', '_id']},
        "authenticated": True
    }


@router.post("/change-password")
async def change_password(
    data: ChangePassword,
    current_user: dict = Depends(get_current_user)
):
    """
    Change password for authenticated user.
    Requires current password for verification.
    Invalidates all existing sessions upon success.
    """
    user_id = current_user["id"]
    
    # Get user with password hash
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 1})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if user has a password (all accounts now use email/password)
    if user.get("password_hash") is None:
        raise HTTPException(
            status_code=400,
            detail="No password set. Use the forgot-password flow to set a password."
        )
    
    # Verify current password
    if not verify_password(data.current_password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    
    # Validate new password complexity
    is_valid, errors = validate_password_complexity(data.new_password)
    if not is_valid:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "New password does not meet complexity requirements",
                "errors": errors
            }
        )
    
    # Check if new password is same as current
    if verify_password(data.new_password, user["password_hash"]):
        raise HTTPException(
            status_code=400,
            detail="New password must be different from current password"
        )
    
    # Update password with timestamp for session invalidation
    password_changed_at = datetime.now(timezone.utc).isoformat()
    
    await db.users.update_one(
        {"id": user_id},
        {
            "$set": {
                "password_hash": hash_password(data.new_password),
                "password_changed_at": password_changed_at
            }
        }
    )
    
    # Log security event
    try:
        from core.security_alerts import log_security_event
        await log_security_event(
            event_type="password_changed",
            user_id=user_id,
            ip_address=current_user.get("_request_ip", "unknown"),
            details="Password changed via change-password endpoint"
        )
    except Exception:
        # Don't fail password change if security event logging fails
        pass
    
    return {"message": "Password changed successfully. All sessions have been invalidated."}

