"""
Pydantic request/response models for the auth package.

All `class XxxRequest(BaseModel)` definitions live here so they can be
imported by every sub-module (`email.py`, `phone.py`, etc.)
without circular dependencies.
"""
from typing import List, Optional

from pydantic import BaseModel


# ============== 2FA ==============

class TwoFactorSetup(BaseModel):
    code: str  # TOTP code from authenticator app


class TwoFactorVerify(BaseModel):
    code: str  # TOTP code or backup code


class TwoFactorDisable(BaseModel):
    password: str


class BackupCodesResponse(BaseModel):
    codes: List[str]
    message: str


# ============== Profile / Password ==============

class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


# ============== Phone ==============

class PhoneLogin(BaseModel):
    phone: str  # Format: +[country_code][number]  e.g. +6512345678
    password: str


class PhoneRegister(BaseModel):
    phone: str
    password: str
    full_name: str
    country_code: str  # e.g. "+65"


# ============== Passkey / WebAuthn ==============

class PasskeyRegistrationStart(BaseModel):
    pass


class PasskeyRegistrationFinish(BaseModel):
    credential_id: str
    public_key: str
    attestation: str


class PasskeyLoginStart(BaseModel):
    pass


class PasskeyLoginFinish(BaseModel):
    credential_id: str
    authenticator_data: str
    client_data_json: str
    signature: str


__all__ = [
    "TwoFactorSetup",
    "TwoFactorVerify",
    "TwoFactorDisable",
    "BackupCodesResponse",
    "ForgotPasswordRequest",
    "ResetPasswordRequest",
    "PhoneLogin",
    "PhoneRegister",
    "PasskeyRegistrationStart",
    "PasskeyRegistrationFinish",
    "PasskeyLoginStart",
    "PasskeyLoginFinish",
]
