import asyncio
import base64
import os
import re
from pathlib import Path
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.fernet import Fernet
from sqlalchemy import text
from dotenv import load_dotenv

# Define backend directory
BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE_PATH = BACKEND_DIR / ".env"

load_dotenv(dotenv_path=ENV_FILE_PATH)

from app.db.session import engine

# Old secrets we want to try for decryption
OLD_SECRETS = [
    "CHANGE_ME_generate_a_strong_random_secret",
    "G8o7kFEy9nY_HPaWCxaEeqEhlOjpDWfuK5tfyjC_LR7b1gePVsqgwhtMTL-XJSrtD69fsIJ1S67Rn6L9rM-GtQ",
    "uAc2l2itrPVhZDDK11-KY_QQsH7mPlzgrLctnVuwrFla-6LVzLU2XWLatSwJmA8C04iT-255JygAeSnv9r5yuQ"
]

def derive_key_from_secret(secret: str) -> bytes:
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=b"ntalk_salt_for_db_urls_constant",
        iterations=100000,
    )
    derived = kdf.derive(secret.encode())
    return base64.urlsafe_b64encode(derived)

def decrypt_with_secrets(ciphertext: str, secrets_list: list) -> str:
    if not ciphertext.startswith("gAAAAA"):
        return ciphertext
    for secret in secrets_list:
        try:
            key = derive_key_from_secret(secret)
            fernet = Fernet(key)
            return fernet.decrypt(ciphertext.encode()).decode()
        except Exception:
            continue
    raise ValueError("Could not decrypt the ciphertext with any of the candidate secrets.")

def update_env_file(new_encryption_key: str):
    env_content = ENV_FILE_PATH.read_text(encoding="utf-8")
    
    # Check if ENCRYPTION_KEY is already defined
    if re.search(r"^ENCRYPTION_KEY\s*=", env_content, re.MULTILINE):
        # Replace existing
        env_content = re.sub(
            r"^ENCRYPTION_KEY\s*=.*$",
            f"ENCRYPTION_KEY={new_encryption_key}",
            env_content,
            flags=re.MULTILINE
        )
        print("Updated existing ENCRYPTION_KEY in .env")
    else:
        # Append under Security section or at the end
        if "# ===== Security =====" in env_content:
            env_content = env_content.replace(
                "# ===== Security =====",
                f"# ===== Security =====\nENCRYPTION_KEY={new_encryption_key}"
            )
            print("Added ENCRYPTION_KEY under Security section in .env")
        else:
            env_content += f"\nENCRYPTION_KEY={new_encryption_key}\n"
            print("Appended ENCRYPTION_KEY to .env")
            
    ENV_FILE_PATH.write_text(env_content, encoding="utf-8")

async def main():
    # 1. Fetch current database master urls
    async with engine.connect() as conn:
        result = await conn.execute(text("SELECT id, db_name, database_url FROM database_master"))
        rows = result.fetchall()
        
    if not rows:
        print("No database records found in database_master. Nothing to migrate.")
        # We still generate the key in .env
        new_key = Fernet.generate_key().decode()
        update_env_file(new_key)
        return
        
    print(f"Found {len(rows)} records. Decrypting...")
    
    decrypted_records = []
    for r_id, db_name, encrypted_url in rows:
        try:
            plaintext_url = decrypt_with_secrets(encrypted_url, OLD_SECRETS)
            decrypted_records.append((r_id, db_name, plaintext_url))
            print(f"Successfully decrypted: {db_name}")
        except Exception as e:
            print(f"Error decrypting {db_name}: {e}")
            return
            
    # 2. Generate new encryption key
    new_key = Fernet.generate_key().decode()
    print(f"Generated new ENCRYPTION_KEY")
    
    # 3. Update .env file
    update_env_file(new_key)
    
    # 4. Encrypt using the new key
    fernet_new = Fernet(new_key.encode())
    encrypted_records = []
    for r_id, db_name, plaintext_url in decrypted_records:
        encrypted_url_new = fernet_new.encrypt(plaintext_url.encode()).decode()
        encrypted_records.append((r_id, encrypted_url_new))
        
    # 5. Save back to database
    async with engine.begin() as conn:
        for r_id, encrypted_url_new in encrypted_records:
            await conn.execute(
                text("UPDATE database_master SET database_url = :url WHERE id = :id"),
                {"url": encrypted_url_new, "id": r_id}
            )
            
    print("Database records successfully updated and re-encrypted with the new ENCRYPTION_KEY!")

if __name__ == "__main__":
    asyncio.run(main())
