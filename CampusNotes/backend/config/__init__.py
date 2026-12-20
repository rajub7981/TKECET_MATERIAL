"""Use PyMySQL as a drop-in MySQLdb replacement (no C compiler needed on Windows)."""
try:
    import MySQLdb  # noqa: F401  (real mysqlclient is installed -> use it)
except ImportError:
    try:
        import pymysql

        pymysql.version_info = (2, 2, 1, "final", 0)  # satisfy Django's mysqlclient version check
        pymysql.install_as_MySQLdb()
    except ImportError:  # SQLite-only environment
        pass
