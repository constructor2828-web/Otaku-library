/**
 * Otaku Library - Main JS Logic
 * Sistema de pestañas: Anime | Películas | Mangas | Favoritos
 */

function getStore() {
    return {
        animes: JSON.parse(localStorage.getItem('ol_animes') || '[]'),
        peliculas: JSON.parse(localStorage.getItem('ol_peliculas') || '[]'),
        mangas: JSON.parse(localStorage.getItem('ol_mangas') || '[]')
    };
}

function seedDemoData() {
    const store = getStore();
    if (store.animes.length === 0) {
        store.animes = [
            { id: 0, title: "Neon Genesis Evangelion", type: "Clásico", image: "assets/animes/0.png", desc: "Un joven es reclutado para pilotar un bio-robot gigante en la batalla contra los Ángeles.", year: 1995 },
            { id: 1, title: "Demon Slayer", type: "Shonen", image: "assets/animes/1.png", desc: "Tanjiro busca una cura para su hermana convertida en demonio.", year: 2019 },
            { id: 2, title: "Attack on Titan", type: "Seinen", image: "assets/animes/2.png", desc: "La humanidad lucha por sobrevivir contra gigantes devoradores.", year: 2013 }
        ];
        localStorage.setItem('ol_animes', JSON.stringify(store.animes));
    }
    if (store.peliculas.length === 0) {
        store.peliculas = [
            { id: 0, title: "Spirited Away", type: "Ghibli", image: "assets/peliculas/0.png", desc: "Chihiro entra en un mundo mágico gobernado por dioses y espíritus.", year: 2001, director: "Hayao Miyazaki" },
            { id: 1, title: "Akira", type: "Cyberpunk", image: "assets/peliculas/1.png", desc: "Neo-Tokyo, 2019: un chico adquiere poderes telekinéticos devastadores.", year: 1988, director: "Katsuhiro Otomo" }
        ];
        localStorage.setItem('ol_peliculas', JSON.stringify(store.peliculas));
    }
    if (store.mangas.length === 0) {
        store.mangas = [
            { id: 0, title: "Chainsaw Man", type: "Shonen", image: "assets/mangas/0.png", desc: "Denji, con deudas masivas, se fusiona con su perro demonio Pochita.", year: 2018 },
            { id: 1, title: "Berserk", type: "Seinen", image: "assets/mangas/1.png", desc: "Guts, un guerrero solitario, busca venganza en un mundo oscuro y brutal.", year: 1989 },
            { id: 2, title: "Vagabond", type: "Seinen", image: "assets/mangas/2.png", desc: "Historia ficcionalizada del legendario espadachín Miyamoto Musashi.", year: 1999 }
        ];
        localStorage.setItem('ol_mangas', JSON.stringify(store.mangas));
    }
}

window.switchTab = function(tabName) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    const btn = document.getElementById('tab-' + tabName);
    const content = document.getElementById('content-' + tabName);
    if (btn) btn.classList.add('active');
    if (content) content.classList.add('active');
    document.getElementById('coleccion')?.scrollIntoView({ behavior: 'smooth' });
};

document.addEventListener('DOMContentLoaded', () => {
    seedDemoData();

    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;
    const globalSearch = document.getElementById('search-input');
    const mangaSearch = document.getElementById('manga-search-input');

    const savedTheme = localStorage.getItem('theme') || 'dark';
    body.className = `${savedTheme}-theme`;

    themeToggle.addEventListener('click', () => {
        if (body.classList.contains('dark-theme')) {
            body.classList.replace('dark-theme', 'light-theme');
            localStorage.setItem('theme', 'light');
        } else {
            body.classList.replace('light-theme', 'dark-theme');
            localStorage.setItem('theme', 'dark');
        }
    });

    // Auth Navigation
    const authNav = document.getElementById('auth-nav');
    const userMenuNav = document.getElementById('user-menu-nav');
    const savedToken = localStorage.getItem('auth_token');
    const savedUser = JSON.parse(localStorage.getItem('auth_user') || 'null');

    if (savedToken && savedUser) {
        authNav.style.display = 'none';
        userMenuNav.style.display = 'block';
        document.getElementById('user-name-nav').textContent = savedUser.username;
        if (savedUser.role === 'admin') {
            document.getElementById('user-badge-nav').textContent = 'ADMIN';
            document.getElementById('user-badge-nav').classList.add('show');
            document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'block');
        }
    } else {
        authNav.style.display = 'flex';
        userMenuNav.style.display = 'none';
    }

    document.getElementById('user-btn-nav')?.addEventListener('click', () => {
        document.getElementById('user-dropdown-nav').classList.toggle('show');
    });

    document.addEventListener('click', e => {
        if (!e.target.closest('#user-menu-nav')) {
            document.getElementById('user-dropdown-nav')?.classList.remove('show');
        }
    });

    document.getElementById('logout-btn-nav')?.addEventListener('click', () => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        window.location.reload();
    });

    // Detail Modal
    const detailModal = document.getElementById('detail-modal');
    const detailImage = document.getElementById('detail-image');
    const detailTitle = document.getElementById('detail-title');
    const detailCategory = document.getElementById('detail-category');
    const detailMeta = document.getElementById('detail-meta');
    const detailDesc = document.getElementById('detail-desc');
    const detailPlayBtn = document.getElementById('detail-play-btn');
    const detailVideoBadge = document.getElementById('detail-video-badge');

    document.querySelector('.detail-close').onclick = () => {
        detailModal.style.display = 'none';
    };
    window.onclick = (event) => {
        if (event.target == detailModal) {
            detailModal.style.display = 'none';
        }
    };

    function showDetail(item, category) {
        detailModal.style.display = 'block';
        detailImage.src = item.image;
        detailImage.alt = item.title;
        detailTitle.textContent = item.title;
        detailCategory.textContent = category;
        detailDesc.textContent = item.desc || 'Sin descripción disponible.';

        let metaHtml = `<span>${item.type || 'N/A'}</span> • <span>${item.year || 'N/A'}</span>`;
        if (item.director) metaHtml += ` • <span>Dir: ${item.director}</span>`;
        if (item.author) metaHtml += ` • <span>Autor: ${item.author}</span>`;
        if (item.volumes) metaHtml += ` • <span>${item.volumes} tomos</span>`;
        detailMeta.innerHTML = metaHtml;

        if (item.video) {
            detailPlayBtn.style.display = 'inline-flex';
            detailVideoBadge.style.display = 'block';
            detailPlayBtn.onclick = () => {
                if (item.video) {
                    const playerUrl = `video-player.html?src=${encodeURIComponent(item.video)}&title=${encodeURIComponent(item.title)}`;
                    window.open(playerUrl, '_blank');
                }
            };
            detailVideoBadge.onclick = () => {
                if (item.video) {
                    const playerUrl = `video-player.html?src=${encodeURIComponent(item.video)}&title=${encodeURIComponent(item.title)}`;
                    window.open(playerUrl, '_blank');
                }
            };
        } else {
            detailPlayBtn.style.display = 'none';
            detailVideoBadge.style.display = 'none';
        }

        // Favorite button
        updateFavoriteBtn(item, category);
    }

    function updateFavoriteBtn(item, category) {
        const favBtn = document.getElementById('detail-favorite-btn');
        const favBtnText = document.getElementById('fav-btn-text');
        const favorites = JSON.parse(localStorage.getItem('ol_favorites') || '[]');
        const isFav = favorites.some(f => f.id === item.id && f.category === category);
        
        favBtn.querySelector('span').textContent = isFav ? '❤️' : '🤍';
        favBtnText.textContent = isFav ? 'En Favoritos' : 'Añadir a Favoritos';
        
        favBtn.onclick = () => {
            let favs = JSON.parse(localStorage.getItem('ol_favorites') || '[]');
            const idx = favs.findIndex(f => f.id === item.id && f.category === category);
            if (idx > -1) {
                favs.splice(idx, 1);
            } else {
                favs.push({ id: item.id, title: item.title, category });
            }
            localStorage.setItem('ol_favorites', JSON.stringify(favs));
            updateFavoriteBtn(item, category);
            if (document.getElementById('tab-favoritos').classList.contains('active')) {
                renderFavorites();
            }
        };
    }

    // Tabs
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const target = document.getElementById('content-' + btn.dataset.tab);
            if (target) target.classList.add('active');
            
            if (btn.dataset.tab === 'favoritos') {
                renderFavorites();
            } else {
                renderAll();
            }
        });
    });

    function makePlaceholder(title) {
        return `https://via.placeholder.com/300x420/1a1823/ff2e7e?text=${encodeURIComponent(title)}`;
    }

    function createCard(item, category) {
        const card = document.createElement('div');
        card.className = 'card animate-in';
        card.innerHTML = `
            <div class="card-img">
                <img src="${item.image}" alt="${item.title}" onerror="this.src='${makePlaceholder(item.title)}'">
                <div class="card-overlay">
                    <button class="btn-primary detail-btn">Ver Detalles</button>
                </div>
            </div>
            <div class="card-content">
                <span class="category-tag">${category} • ${item.type || 'N/A'} • ${item.year || 'N/A'}</span>
                <h4>${item.title}</h4>
                <p>${item.desc || 'Sin descripción.'}</p>
            </div>
        `;
        card.addEventListener('click', e => {
            if (!e.target.classList.contains('detail-btn')) {
                showDetail(item, category);
            }
        });
        card.querySelector('.detail-btn').addEventListener('click', e => {
            e.stopPropagation();
            showDetail(item, category);
        });
        return card;
    }

    function renderGrid(gridId, items, category, filter = '') {
        const grid = document.getElementById(gridId);
        if (!grid) return;
        grid.innerHTML = '';
        const lower = filter.toLowerCase();
        const filtered = filter
            ? items.filter(i => i.title.toLowerCase().includes(lower) || (i.desc || '').toLowerCase().includes(lower) || (i.type || '').toLowerCase().includes(lower))
            : items;

        if (filtered.length === 0) {
            grid.innerHTML = '<p class="no-results">No se encontraron resultados...</p>';
            return;
        }
        filtered.forEach(item => grid.appendChild(createCard(item, category)));
    }

    function renderFavorites() {
        const grid = document.getElementById('favoritos-grid');
        if (!grid) return;
        grid.innerHTML = '';
        
        const favorites = JSON.parse(localStorage.getItem('ol_favorites') || '[]');
        const store = getStore();
        
        if (favorites.length === 0) {
            grid.innerHTML = '<p class="no-results">Aún no tienes favoritos. ¡Explora y añade los que más te gusten! ❤️</p>';
            return;
        }

        favorites.forEach(fav => {
            let item = null;
            if (fav.category === 'anime') {
                item = store.animes.find(a => a.id === fav.id);
            } else if (fav.category === 'peliculas') {
                item = store.peliculas.find(p => p.id === fav.id);
            } else if (fav.category === 'mangas') {
                item = store.mangas.find(m => m.id === fav.id);
            }
            if (item) {
                grid.appendChild(createCard(item, fav.category));
            }
        });
    }

    function renderAll(filter = '') {
        const store = getStore();
        renderGrid('anime-grid', store.animes, 'anime', filter);
        renderGrid('peliculas-grid', store.peliculas, 'peliculas', filter);
        renderGrid('mangas-grid', store.mangas, 'mangas', filter);
        updateStats(store);
    }

    function updateStats(store) {
        animateCount('stat-animes', store.animes.length);
        animateCount('stat-pelis', store.peliculas.length);
        animateCount('stat-mangas', store.mangas.length);
    }

    function animateCount(id, target) {
        const el = document.getElementById(id);
        if (!el) return;
        let current = 0;
        const step = Math.max(1, Math.ceil(target / 30));
        const interval = setInterval(() => {
            current = Math.min(current + step, target);
            el.textContent = current;
            if (current >= target) clearInterval(interval);
        }, 50);
    }

    globalSearch?.addEventListener('input', () => {
        renderAll(globalSearch.value);
    });

    mangaSearch?.addEventListener('input', () => {
        const store = getStore();
        renderGrid('mangas-grid', store.mangas, 'mangas', mangaSearch.value);
    });

    // Unlock Modal (mantener por compatibilidad)
    const modal = document.getElementById('unlock-modal');
    const closeBtn = document.querySelector('.unlock-close');
    const submitBtn = document.getElementById('submit-unlock');
    const codeInput = document.getElementById('unlock-code');
    const messageDiv = document.getElementById('unlock-message');

    function showUnlockModal() {
        modal.style.display = 'block';
        codeInput.value = '';
        messageDiv.textContent = '';
        messageDiv.className = '';
    }

    closeBtn.onclick = () => modal.style.display = 'none';
    window.onclick = (event) => { if (event.target == modal) modal.style.display = 'none'; };

    submitBtn.onclick = async () => {
        const code = codeInput.value.trim();
        if (!code) return;
        try {
            const response = await fetch('/api/unlock', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code })
            });
            const data = await response.json();
            if (data.success) {
                messageDiv.textContent = data.message;
                messageDiv.className = 'success-msg';
                localStorage.setItem('library_unlocked', 'true');
                setTimeout(() => { modal.style.display = 'none'; renderAll(); }, 1500);
            } else {
                messageDiv.textContent = data.message;
                messageDiv.className = 'error-msg';
            }
        } catch (error) {
            messageDiv.textContent = 'Error al conectar con el servidor';
            messageDiv.className = 'error-msg';
        }
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.section-header, .about-content').forEach(el => observer.observe(el));

    renderAll();

    window.addEventListener('storage', () => {
        const currentTab = document.querySelector('.tab-btn.active')?.dataset.tab;
        if (currentTab === 'favoritos') {
            renderFavorites();
        } else {
            renderAll(globalSearch?.value || '');
        }
    });
});
