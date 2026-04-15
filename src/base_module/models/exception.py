class ModuleException(Exception):
    """."""

    prefix = 'ModuleException'

    def __init__(self, msg: str = '', data: dict = None, code: int = 500):
        """."""

        self.msg = msg
        self.message = msg  # Для совместимости
        self.data = data
        self.code = code

    def json(self) -> dict:
        return {
            'error': self.msg,
            'code': self.code,
            'data': self.data or {},
            'details': self.data or {}  # Для совместимости с деталями
        }

    def __repr__(self):
        name = type(self).__name__
        return f'{name}({self}) {self.code} {self.data}'
