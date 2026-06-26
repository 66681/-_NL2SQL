"""
@Author : Seren
@Date : 2026/6/26 09:21
@Description: 
"""
import json
from datetime import datetime, date

# app/models/custom_types.py
from sqlalchemy.types import JSON


class DatetimeJSON(JSON):
    """支持 datetime 序列化的 JSON 类型 - 存入和读取自动处理"""

    @staticmethod
    def process_bind_param(value, dialect):
        """存入数据库时调用：Python对象 → JSON字符串"""
        if value is not None:
            def json_serial(obj):
                if isinstance(obj, (datetime, date)):
                    return obj.isoformat()
                return obj

            return json.dumps(value, default=json_serial, ensure_ascii=False)
        return value

    @staticmethod
    def process_result_value(value, dialect):
        """从数据库读取时调用：JSON字符串 → Python对象"""
        if value is not None:
            return json.loads(value)
        return value
