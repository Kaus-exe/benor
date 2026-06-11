const API_BASE = 'https://kausbullw.pythonanywhere.com/api/movies/';

async function fetchWithAuth(url, options = {}) {
    const sessionKey = localStorage.getItem('session_key');
    if (!options.headers) {
        options.headers = {};
    }
    if (sessionKey) {
        options.headers['Authorization'] = sessionKey;
    }
    return fetch(url, options);
}

function navigateTo(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.add('hidden'));
    document.getElementById(`page-${pageId}`).classList.remove('hidden');

    document.querySelectorAll('.nav-links a').forEach(link => {
        if (link.dataset.page === pageId) link.classList.add('active');
        else link.classList.remove('active');
    });

    if (pageId === 'genres') loadGenres();
    if (pageId === 'movies') {
        loadGenresForFiltersAndForms();
        loadMovies();
    }
}

document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo(e.target.dataset.page);
    });
});

async function checkAuthStatus() {
    try {
        const response = await fetchWithAuth(`${API_BASE}/auth/check/`);
        if (response.ok) {
            const data = await response.json();
            if (data.authenticated) {
                document.getElementById('main-nav').classList.remove('hidden');
                navigateTo('movies');
                return;
            }
        }
        document.getElementById('main-nav').classList.add('hidden');
        navigateTo('login');
    } catch (err) {
        document.getElementById('main-nav').classList.add('hidden');
        navigateTo('login');
    }
}

async function handleLogin(event) {
    event.preventDefault();
    const usernameInput = document.getElementById('username').value;
    const passwordInput = document.getElementById('password').value;

    try {
        const response = await fetch(`${API_BASE}/auth/login/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: usernameInput, password: passwordInput })
        });

        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('session_key', data.session_key);
            document.getElementById('main-nav').classList.remove('hidden');
            navigateTo('movies');
        } else {
            const errorData = await response.json();
            alert(errorData.error || 'Ошибка авторизации!');
        }
    } catch (err) {
        alert('Не удалось связаться с бэкенд-сервером.');
    }
}

async function handleLogout() {
    await fetchWithAuth(`${API_BASE}/auth/logout/`);
    localStorage.removeItem('session_key');
    document.getElementById('main-nav').classList.add('hidden');
    navigateTo('login');
}

async function loadGenres() {
    const response = await fetchWithAuth(`${API_BASE}/genres/`);

    if (!response.ok) {
        return;
    }

    const genres = await response.json();
    const tbody = document.getElementById('genres-tbody');
    tbody.innerHTML = '';

    genres.forEach(g => {
        tbody.innerHTML += `
            <tr>
                <td>${g.id}</td>
                <td><strong>${g.name}</strong></td>
                <td>${g.description || '<span class="form-note">Нет описания</span>'}</td>
                <td class="text-right">
                    <button class="btn-edit" onclick="openEditGenreModal(${g.id}, '${g.name}', '${g.description || ''}')">Редактировать</button>
                    <button class="btn-danger" onclick="deleteGenre(${g.id})">Удалить</button>
                </td>
            </tr>
        `;
    });
}

function openGenreModal() {
    document.getElementById('genre-id').value = '';
    document.getElementById('genre-form').reset();
    document.getElementById('genre-modal-title').innerText = 'Добавить новый жанр';
    document.getElementById('genre-modal').classList.remove('hidden');
}

function closeGenreModal() {
    document.getElementById('genre-modal').classList.add('hidden');
}

function openEditGenreModal(id, name, desc) {
    document.getElementById('genre-id').value = id;
    document.getElementById('genre-name').value = name;
    document.getElementById('genre-description').value = desc;
    document.getElementById('genre-modal-title').innerText = 'Редактировать жанр';
    document.getElementById('genre-modal').classList.remove('hidden');
}

async function saveGenre(event) {
    event.preventDefault();
    const id = document.getElementById('genre-id').value;
    const name = document.getElementById('genre-name').value;
    const description = document.getElementById('genre-description').value;

    const url = id ? `${API_BASE}/genres/${id}/` : `${API_BASE}/genres/`;
    const method = id ? 'PUT' : 'POST';

    const response = await fetchWithAuth(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description })
    });

    if (response.ok) {
        closeGenreModal();
        loadGenres();
    } else {
        const err = await response.json();
        alert(err.error || 'Ошибка при сохранении жанра');
    }
}

async function deleteGenre(id) {
    if (!confirm('Вы уверены, что хотите удалить этот жанр?')) return;
    const response = await fetchWithAuth(`${API_BASE}/genres/${id}/`, { method: 'DELETE' });

    if (response.ok) {
        loadGenres();
    } else {
        const err = await response.json();
        alert(err.error || 'Не удалось удалить жанр.');
    }
}

async function loadGenresForFiltersAndForms() {
    const response = await fetchWithAuth(`${API_BASE}/genres/`);

    if (!response.ok) {
        return;
    }

    const genres = await response.json();

    const filterSelect = document.getElementById('filter-genre');
    const formSelect = document.getElementById('movie-genre');

    const currentFilterVal = filterSelect.value;

    filterSelect.innerHTML = '<option value="">Все жанры</option>';
    formSelect.innerHTML = '';

    genres.forEach(g => {
        filterSelect.innerHTML += `<option value="${g.id}">${g.name}</option>`;
        formSelect.innerHTML += `<option value="${g.id}">${g.name}</option>`;
    });

    filterSelect.value = currentFilterVal;
}

async function loadMovies() {
    const search = document.getElementById('search-title').value;
    const genreId = document.getElementById('filter-genre').value;
    const yearFrom = document.getElementById('filter-year-from').value;
    const yearTo = document.getElementById('filter-year-to').value;

    const queryParams = new URLSearchParams({
        search: search,
        genre_id: genreId,
        year_from: yearFrom,
        year_to: yearTo
    });

    const response = await fetchWithAuth(`${API_BASE}/movies/?${queryParams}`);
    if (!response.ok) {
        return;
    }

    const movies = await response.json();
    const tbody = document.getElementById('movies-tbody');
    tbody.innerHTML = '';

    movies.forEach(m => {
        let trailerCleanUrl = '';

let cleanPosterPath = m.poster_path.replace('/media/media/', '/media/');
let cleanTrailerPath = m.trailer_path.replace('/media/media/', '/media/');

if (cleanTrailerPath && !cleanTrailerPath.includes('youtube.com') && !cleanTrailerPath.includes('youtu.be')) {
    trailerCleanUrl = `http://127.0.0.1:8000${cleanTrailerPath}`;
} else {
    trailerCleanUrl = cleanTrailerPath;
}

const posterUrl = `http://127.0.0.1:8000${cleanPosterPath}`;

        tbody.innerHTML += `
            <tr>
                <td><img src="${posterUrl}" class="poster-thumb" alt="Постер"></td>
                <td><strong>${m.title}</strong><br><span style="font-size:0.8rem; color:var(--text-light)">Год: ${m.release_year}</span></td>
                <td><span class="badge">${m.genre_name}</span></td>
                <td><span style="font-size:0.85rem">${m.description || ''}</span></td>
                <td><button class="btn-primary" style="padding: 5px 10px; font-size: 0.75rem;" onclick="openVideoPlayer('${trailerCleanUrl}')">▶ Смотреть</button></td>
                <td class="text-right">
                    <button class="btn-edit" onclick="openEditMovieModal(${m.id}, '${m.title}', ${m.release_year}, ${m.genre_id}, '${m.description || ''}')">Ред.</button>
                    <button class="btn-danger" onclick="deleteMovie(${m.id})">Удалить</button>
                </td>
            </tr>
        `;
    });
}

function openMovieModal() {
    document.getElementById('movie-id').value = '';
    document.getElementById('movie-form').reset();
    document.getElementById('movie-modal-title').innerText = 'Добавить новый фильм';
    document.getElementById('movie-modal').classList.remove('hidden');
}

function closeMovieModal() {
    document.getElementById('movie-modal').classList.add('hidden');
}

function openEditMovieModal(id, title, year, genreId, desc) {
    document.getElementById('movie-id').value = id;
    document.getElementById('movie-title').value = title;
    document.getElementById('movie-year').value = year;
    document.getElementById('movie-genre').value = genreId;
    document.getElementById('movie-description').value = desc;
    document.getElementById('movie-modal-title').innerText = 'Редактировать фильм';
    document.getElementById('movie-modal').classList.remove('hidden');
}

async function saveMovie(event) {
    event.preventDefault();
    const id = document.getElementById('movie-id').value;

    const formData = new FormData();
    formData.append('title', document.getElementById('movie-title').value);
    formData.append('release_year', document.getElementById('movie-year').value);
    formData.append('genre_id', document.getElementById('movie-genre').value);
    formData.append('description', document.getElementById('movie-description').value);

    const posterFile = document.getElementById('movie-poster').files[0];
    const trailerFile = document.getElementById('movie-trailer').files[0];

    if (posterFile) formData.append('poster', posterFile);
    if (trailerFile) formData.append('trailer', trailerFile);

    const url = id ? `${API_BASE}/movies/${id}/` : `${API_BASE}/movies/`;

    const sessionKey = localStorage.getItem('session_key');
    const headers = {};
    if (sessionKey) {
        headers['Authorization'] = sessionKey;
    }

    const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: formData
    });

    if (response.ok) {
        closeMovieModal();
        loadMovies();
    } else {
        alert('Ошибка при сохранении фильма и медиафайлов');
    }
}

async function deleteMovie(id) {
    if (!confirm('Вы действительно хотите полностью удалить фильм и его медиафайлы с сервера?')) return;

    const response = await fetchWithAuth(`${API_BASE}/movies/${id}/`, { method: 'DELETE' });
    if (response.ok) {
        loadMovies();
    } else {
        alert('Не удалось удалить фильм');
    }
}

function openVideoPlayer(videoUrl) {
    const container = document.getElementById('video-player-container');
    const badge = document.getElementById('youtube-badge');
    const modal = document.getElementById('video-modal');

    if (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) {
        let videoId = '';
        if (videoUrl.includes('youtu.be/')) {
            videoId = videoUrl.split('youtu.be/')[1].split(/[?#]/)[0];
        } else if (videoUrl.includes('v=')) {
            videoId = videoUrl.split('v=')[1].split(/[&?#]/)[0];
        } else if (videoUrl.includes('embed/')) {
            videoId = videoUrl.split('embed/')[1].split(/[?#]/)[0];
        }

        container.innerHTML = `
            <iframe
                width="100%"
                height="100%"
                src="https://www.youtube.com/embed/${videoId}?autoplay=1"
                title="YouTube video player"
                frameborder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowfullscreen>
            </iframe>`;
        badge.classList.remove('hidden');
    } else {
        container.innerHTML = `
            <video id="local-video-player" src="${videoUrl}" controls style="width:100%; height:100%; object-fit:contain;"></video>
        `;
        badge.classList.add('hidden');
        setTimeout(() => {
            const player = document.getElementById('local-video-player');
            if (player) player.play();
        }, 100);
    }
    modal.classList.remove('hidden');
}

function closeVideoModal() {
    const container = document.getElementById('video-player-container');
    const badge = document.getElementById('youtube-badge');
    container.innerHTML = '';
    badge.classList.add('hidden');
    document.getElementById('video-modal').classList.add('hidden');
}

checkAuthStatus();