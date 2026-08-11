operations_registry = {}

def register_operation(name):
    def decorator(func):
        operations_registry[name] = func
        return func
    return decorator

def get_operation(name):
    return operations_registry.get(name)
