from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    path('auth/login/', views.api_login),
    path('auth/logout/', views.api_logout),
    path('auth/check/', views.check_auth),

    path('genres/', views.genre_list_create),
    path('genres/<int:pk>/', views.genre_detail),

    path('movies/', views.movie_list_create),
    path('movies/<int:pk>/', views.movie_detail),
]