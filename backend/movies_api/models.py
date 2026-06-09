import os
from django.db import models
from django.contrib.auth.models import User

class Genre(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, null=True)

    def __str__(self):
        return self.name

class Movie(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    release_year = models.IntegerField()
    genre = models.ForeignKey(Genre, on_delete=models.PROTECT)
    poster_path = models.ImageField(upload_to='posters/')
    trailer_path = models.FileField(upload_to='trailers/')

    def delete(self, *args, **kwargs):
        if self.poster_path and os.path.isfile(self.poster_path.path):
            os.remove(self.poster_path.path)
        if self.trailer_path and os.path.isfile(self.trailer_path.path):
            os.remove(self.trailer_path.path)
        super().delete(*args, **kwargs)