import argparse
from getpass import getpass

from fastapi import HTTPException
from pydantic import ValidationError

from main import Credentials, create_user, initialize

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Tạo tài khoản quản trị cục bộ.")
    parser.add_argument("email")
    args = parser.parse_args()
    password = getpass("Mật khẩu quản trị: ")
    if password != getpass("Nhập lại mật khẩu: "):
        parser.exit(1, "Hai mật khẩu không khớp.\n")
    try:
        initialize()
        create_user(Credentials(email=args.email, password=password), role="admin")
    except ValidationError:
        parser.exit(1, "Email tối đa 254 ký tự. Mật khẩu cần từ 8 đến 128 ký tự.\n")
    except HTTPException as error:
        parser.exit(1, f"{error.detail}\n")
    print("Đã tạo tài khoản quản trị.")
