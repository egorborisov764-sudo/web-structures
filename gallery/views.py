import base64
from datetime import timedelta
from django.utils import timezone
from django.shortcuts import render, redirect
from django.contrib import messages
from django.core.files.base import ContentFile
from django.core.paginator import Paginator
from .models import Asset
from .forms import AssetForm


def home(request):
    """Главная страница: поиск, сортировка, фильтр по дате и пагинация."""
    # Получаем параметры из GET-запроса
    search_query = request.GET.get('q', '')
    ordering = request.GET.get('ordering', 'new')
    days_filter = request.GET.get('days', '')  # Пустая строка = все записи

    # Базовый запрос
    assets = Asset.objects.all()

    # ФИЛЬТР ПО ДАТЕ (улучшенная версия)
    if days_filter and days_filter.isdigit():
        try:
            days_int = int(days_filter)
            if days_int > 0:
                time_threshold = timezone.now() - timedelta(days=days_int)
                assets = assets.filter(created_at__gte=time_threshold)
        except ValueError:
            pass  # Игнорируем некорректные значения

    # ПОИСК
    if search_query:
        assets = assets.filter(title__icontains=search_query)

    # СОРТИРОВКА
    if ordering == 'old':
        assets = assets.order_by('created_at')
    elif ordering == 'name':
        assets = assets.order_by('title')
    else:  # new
        assets = assets.order_by('-created_at')

    # ПАГИНАЦИЯ
    paginator = Paginator(assets, 8)
    page_number = request.GET.get('page')
    page_obj = paginator.get_page(page_number)

    # Подсчет активных фильтров для UI
    active_filters = {
        'search': bool(search_query),
        'ordering': ordering != 'new',
        'days': bool(days_filter),
    }

    context_data = {
        'page_title': 'Главная Галерея',
        'page_obj': page_obj,
        'search_query': search_query,
        'ordering': ordering,
        'days_filter': days_filter,
        'active_filters': active_filters,
        'total_count': assets.count(),  # Общее количество после фильтрации
    }
    return render(request, 'gallery/index.html', context_data)


def upload(request):
    """Загрузка модели и сохранение автоматически сгенерированного превью."""
    if request.method == 'POST':
        form = AssetForm(request.POST, request.FILES)
        
        if form.is_valid():
            new_asset = form.save(commit=False)
            image_data = request.POST.get('image_data')

            # Обработка превью из base64
            if image_data:
                try:
                    format, imgstr = image_data.split(';base64,')
                    ext = format.split('/')[-1]
                    data = base64.b64decode(imgstr)
                    file_name = f"thumb_{new_asset.title}.{ext}"
                    new_asset.image.save(file_name, ContentFile(data), save=False)
                except Exception as e:
                    messages.warning(request, f'Модель "{new_asset.title}" загружена, но превью не удалось сохранить.')
                    print(f"Ошибка обработки превью: {e}")

            new_asset.save()
            
            # ✅ УЛУЧШЕННОЕ СООБЩЕНИЕ с названием модели
            messages.success(
                request, 
                f'✅ Модель "<strong>{new_asset.title}</strong>" успешно загружена!'
            )
            return redirect('home')
        else:
            # ❌ Сообщение об ошибках валидации формы
            for field, errors in form.errors.items():
                for error in errors:
                    messages.error(request, f'Ошибка в поле "{field}": {error}')
    else:
        form = AssetForm()
    
    return render(request, 'gallery/upload.html', {'form': form})
