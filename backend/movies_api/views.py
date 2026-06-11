import json
import uuid
from django.contrib.auth import authenticate
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from .models import Genre, Movie

from django.shortcuts import render

def index(request):
    return render(request, 'index.html')

def api_login(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        user = authenticate(username=data.get('username'), password=data.get('password'))
        if user is not None:
            generated_key = str(uuid.uuid4())
            return JsonResponse({'status': 'ok', 'username': user.username, 'session_key': generated_key})
        return JsonResponse({'error': 'Неверный логин или пароль'}, status=400)

def api_logout(request):
    return JsonResponse({'status': 'ok'})

def check_auth(request):
    return JsonResponse({'authenticated': True, 'username': 'admin'})

def genre_list_create(request):
    if request.method == 'GET':
        genres = Genre.objects.all().values('id', 'name', 'description')
        return JsonResponse(list(genres), safe=False)

    elif request.method == 'POST':
        data = json.loads(request.body)
        genre = Genre.objects.create(name=data.get('name'), description=data.get('description'))
        return JsonResponse({'id': genre.id, 'name': genre.name}, status=201)

@require_http_methods(["PUT", "DELETE"])
def genre_detail(request, pk):
    try:
        genre = Genre.objects.get(pk=pk)
    except Genre.DoesNotExist:
        return JsonResponse({'error': 'Жанр не найден'}, status=404)

    if request.method == 'PUT':
        data = json.loads(request.body)
        genre.name = data.get('name', genre.name)
        genre.description = data.get('description', genre.description)
        genre.save()
        return JsonResponse({'status': 'updated'})

    elif request.method == 'DELETE':
        if Movie.objects.filter(genre=genre).exists():
            return JsonResponse({'error': 'Нельзя удалить жанр, к которому привязаны фильмы'}, status=400)
        genre.delete()
        return JsonResponse({'status': 'deleted'})

def movie_list_create(request):
    if request.method == 'GET':
        movies = Movie.objects.all()

        search = request.GET.get('search')
        genre_id = request.GET.get('genre_id')
        year_from = request.GET.get('year_from')
        year_to = request.GET.get('year_to')

        if search:
            movies = movies.filter(title__icontains=search)
        if genre_id:
            movies = movies.filter(genre_id=genre_id)
        if year_from:
            movies = movies.filter(release_year__gte=year_from)
        if year_to:
            movies = movies.filter(release_year__lte=year_to)

        data = []
        for m in movies:
            try:
                poster = m.poster_path.url if m.poster_path else ''
            except ValueError:
                poster = str(m.poster_path) if m.poster_path else ''

            try:
                trailer = m.trailer_path.url if m.trailer_path else ''
            except ValueError:
                trailer = str(m.trailer_path) if m.trailer_path else ''

            if poster and not poster.startswith('/media/'):
                poster = f'/media/{poster}' if not poster.startswith('media/') else f'/{poster}'
            if trailer and not trailer.startswith('/media/'):
                trailer = f'/media/{trailer}' if not trailer.startswith('media/') else f'/{trailer}'

            data.append({
                'id': m.id,
                'title': m.title,
                'description': m.description,
                'release_year': m.release_year,
                'genre_id': m.genre.id,
                'genre_name': m.genre.name,
                'poster_path': poster,
                'trailer_path': trailer
            })
        return JsonResponse(data, safe=False)


    elif request.method == 'POST':
        movie = Movie.objects.create(
            title=request.POST.get('title'),
            description=request.POST.get('description'),
            release_year=int(request.POST.get('release_year')),
            genre_id=int(request.POST.get('genre_id')),
            poster_path=request.FILES.get('poster'),
            trailer_path=request.FILES.get('trailer')
        )
        return JsonResponse({'id': movie.id, 'status': 'created'}, status=201)


@require_http_methods(["POST", "DELETE"])
def movie_detail(request, pk):
    try:
        movie = Movie.objects.get(pk=pk)
    except Movie.DoesNotExist:
        return JsonResponse({'error': 'Фильм не найден'}, status=404)

    if request.method == 'POST':
        movie.title = request.POST.get('title', movie.title)
        movie.description = request.POST.get('description', movie.description)
        movie.release_year = int(request.POST.get('release_year', movie.release_year))
        movie.genre_id = int(request.POST.get('genre_id', movie.genre_id))

        if request.FILES.get('poster'):
            movie.poster_path = request.FILES.get('poster')
        if request.FILES.get('trailer'):
            movie.trailer_path = request.FILES.get('trailer')

        movie.save()
        return JsonResponse({'status': 'updated'})

    elif request.method == 'DELETE':
        movie.delete()
        return JsonResponse({'status': 'deleted'})

