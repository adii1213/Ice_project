import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    DB_HOST = os.getenv('DB_HOST', 'localhost')
    DB_USER = os.getenv('DB_USER', 'root')
    DB_PASSWORD = "Adii@1213"
    DB_NAME = os.getenv('DB_NAME', 'ice_institute')
    SECRET_KEY = os.getenv('SECRET_KEY', 'default-secret-key')
    PORT = int(os.getenv('PORT', 5000))
    
    @staticmethod
    def get_db_config():
        return {
            'host': Config.DB_HOST,
            'user': Config.DB_USER,
            'password': Config.DB_PASSWORD,
            'database': Config.DB_NAME
        }