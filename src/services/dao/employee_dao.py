from typing import Dict, List, Any

from base_module.models import ModuleException
from base_module.models.logger import ClassesLoggerAdapter
from models.employee import Employee
from sqlalchemy.orm import Session as PGSession


class EmployeeDAO:
    """DAO для работы с сотрудниками"""

    VALID_ROLES = {'waiter', 'chef', 'admin'}

    def __init__(self, pg_connection: PGSession):
        self._pg = pg_connection
        self._logger = ClassesLoggerAdapter.create(self)

    def create(
        self,
        name: str,
        role: str = 'waiter',
        phone: str = None,
    ) -> Dict[str, Any]:
        """Создание нового сотрудника"""

        if role not in self.VALID_ROLES:
            raise ModuleException(
                f'Invalid role. Must be one of: {", ".join(self.VALID_ROLES)}',
                {'data': ''},
                400
            )

        with self._pg.begin():
            employee = Employee(
                name=name,
                role=role,
                phone=phone,
            )
            self._pg.add(employee)
            self._pg.flush()
            self._pg.refresh(employee)

            self._logger.debug(
                'Сотрудник успешно создан',
                extra={'name': name, 'role': role, 'id': employee.id}
            )

        return employee.dump()

    def get_by_id(self, employee_id: int) -> Dict[str, Any]:
        """Получение сотрудника по ID"""

        with self._pg.begin():
            employee = self._pg.query(Employee).filter(
                Employee.id == employee_id
            ).first()

            if not employee:
                raise ModuleException(
                    'Employee not found',
                    {'data': ''},
                    404
                )

            self._logger.debug('Сотрудник получен', extra={'id': employee_id})
            return employee.dump()

    def get_all(self) -> List[Dict[str, Any]]:
        """Получение всех сотрудников"""

        with self._pg.begin():
            employees = self._pg.query(Employee).all()

            self._logger.debug(f'Получено {len(employees)} сотрудников')
            return [e.dump() for e in employees]

    def get_by_role(self, role: str) -> List[Dict[str, Any]]:
        """Получение сотрудников по роли"""

        if role not in self.VALID_ROLES:
            raise ModuleException(
                f'Invalid role. Must be one of: {", ".join(self.VALID_ROLES)}',
                {'data': ''},
                400
            )

        with self._pg.begin():
            employees = self._pg.query(Employee).filter(
                Employee.role == role
            ).all()

            self._logger.debug(
                f'Получено {len(employees)} сотрудников с ролью',
                extra={'role': role}
            )
            return [e.dump() for e in employees]

    def get_by_name(
        self,
        name: str,
        partial: bool = True,
    ) -> List[Dict[str, Any]]:
        """Получение сотрудника по имени"""

        with self._pg.begin():
            query = self._pg.query(Employee)

            if partial:
                query = query.filter(Employee.name.ilike(f'%{name}%'))
            else:
                query = query.filter(Employee.name == name)

            employees = query.all()

            self._logger.debug(
                f'Найдено {len(employees)} сотрудников по имени',
                extra={'name': name}
            )
            return [e.dump() for e in employees]

    def update(
        self,
        employee_id: int,
        **kwargs,
    ) -> Dict[str, Any]:
        """Обновление сотрудника"""

        if 'role' in kwargs and kwargs['role'] not in self.VALID_ROLES:
            raise ModuleException(
                f'Invalid role. Must be one of: {", ".join(self.VALID_ROLES)}',
                {'data': ''},
                400
            )

        with self._pg.begin():
            employee = self._pg.query(Employee).filter(
                Employee.id == employee_id
            ).first()

            if not employee:
                raise ModuleException(
                    'Employee not found',
                    {'data': ''},
                    404
                )

            for key, value in kwargs.items():
                if hasattr(employee, key) and value is not None:
                    setattr(employee, key, value)

            self._pg.add(employee)
            self._pg.flush()
            self._pg.refresh(employee)

            self._logger.debug('Сотрудник обновлён', extra={'id': employee_id})

        return employee.dump()

    def delete(self, employee_id: int) -> Dict[str, Any]:
        """Удаление сотрудника"""

        with self._pg.begin():
            employee = self._pg.query(Employee).filter(
                Employee.id == employee_id
            ).first()

            if not employee:
                raise ModuleException(
                    'Employee not found',
                    {'data': ''},
                    404
                )

            employee_dict = employee.dump()
            self._pg.delete(employee)

            self._logger.debug('Сотрудник удалён', extra={'id': employee_id})

        return employee_dict
