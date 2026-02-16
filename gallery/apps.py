from django.apps import AppConfig


class GalleryConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'gallery'

    # Этот метод запускается один раз при старте сервера
    def ready(self):
        # Импорт сигналов внутри метода ready важен, чтобы избежать 
        # проблем с круговыми импортами при запуске Django
        import gallery.signals 
