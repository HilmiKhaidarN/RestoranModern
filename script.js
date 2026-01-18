// Restaurant App - Enhanced Version
class RestaurantApp {
    constructor() {
        this.currentPage = 'home';
        this.currentUser = null;
        this.cart = [];
        this.favorites = [];
        this.orderHistory = [];
        this.ratings = {};
        this.meals = [];
        this.categories = [];
        this.cache = new Map();
        this.currentTheme = 'default';
        this.deferredPrompt = null;
        this.wasOffline = false;
        this.popularSearches = ['Chicken', 'Beef', 'Pasta', 'Pizza', 'Salad', 'Soup', 'Dessert', 'Seafood'];
        this.init();
    }

    init() {
        this.loadUser();
        this.loadCart();
        this.loadFavorites();
        this.loadOrderHistory();
        this.loadRatings();
        this.loadTheme();
        this.bindEvents();
        this.updateAuthUI();
        this.updateCartUI();
        this.updateFavoritesUI();
        this.initFAB();
        this.initPWA();
        this.initNotifications();
        this.initScrollProgress();
        this.initBackToTop();
        this.initSearchSuggestions();
        this.checkOnlineStatus();
    }

    // Event Bindings
    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-link[data-page]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(e.target.closest('.nav-link').dataset.page);
            });
        });

        // Dropdown navigation
        document.querySelectorAll('.dropdown-item[data-page]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(e.target.closest('.dropdown-item').dataset.page);
            });
        });

        // Mobile menu toggle
        const navToggle = document.getElementById('nav-toggle');
        const navMenu = document.getElementById('nav-menu');
        navToggle?.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            const icon = navToggle.querySelector('i');
            icon.className = navMenu.classList.contains('active') ? 'fas fa-times' : 'fas fa-bars';
        });

        // Close mobile menu on link click
        document.querySelectorAll('.nav-link, .dropdown-item').forEach(link => {
            link.addEventListener('click', () => {
                navMenu?.classList.remove('active');
                const icon = navToggle?.querySelector('i');
                if (icon) icon.className = 'fas fa-bars';
            });
        });

        // CTA buttons
        document.querySelectorAll('.cta-button').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = e.target.closest('.cta-button').dataset.page;
                if (page) this.navigateTo(page);
            });
        });

        // Profile buttons
        document.querySelectorAll('.profile-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = e.target.closest('.profile-btn').dataset.page;
                if (page) this.navigateTo(page);
            });
        });

        // Clear data button
        document.getElementById('clear-data-btn')?.addEventListener('click', () => {
            this.clearAllData();
        });

        // Auth forms
        document.getElementById('login-form')?.addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('register-form')?.addEventListener('submit', (e) => this.handleRegister(e));
        document.getElementById('show-register')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.navigateTo('register');
        });
        document.getElementById('show-login')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.navigateTo('login');
        });

        // User menu
        document.getElementById('user-btn')?.addEventListener('click', () => {
            document.getElementById('user-dropdown').classList.toggle('show');
        });
        document.getElementById('logout-btn')?.addEventListener('click', () => this.logout());

        // Search and filter
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            let timeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(timeout);
                timeout = setTimeout(() => this.handleSearch(e.target.value), 300);
            });
        }
        document.getElementById('category-filter')?.addEventListener('change', (e) => {
            this.handleCategoryFilter(e.target.value);
        });

        // Retry button
        document.getElementById('retry-menu')?.addEventListener('click', () => this.loadMenuPage());

        // Rating modal
        this.bindRatingEvents();

        // Share modal
        this.bindShareEvents();

        // Close dropdowns when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.user-menu')) {
                document.getElementById('user-dropdown')?.classList.remove('show');
            }
            if (!e.target.closest('.fab-container')) {
                this.closeFAB();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
                this.closeFAB();
            }
        });
    }

    // Navigation
    navigateTo(page) {
        const protectedPages = ['cart', 'favorites', 'history', 'profile'];
        
        if (protectedPages.includes(page) && !this.currentUser) {
            this.showToast('Silakan login terlebih dahulu', 'error');
            page = 'login';
        }

        if ((page === 'login' || page === 'register') && this.currentUser) {
            page = 'home';
        }

        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById(`${page}-page`)?.classList.add('active');

        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.page === page || (page === 'menu-detail' && link.dataset.page === 'menu')) {
                link.classList.add('active');
            }
        });

        this.currentPage = page;
        this.loadPageContent(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async loadPageContent(page) {
        switch (page) {
            case 'menu':
                await this.loadMenuPage();
                break;
            case 'cart':
                this.renderCartPage();
                break;
            case 'favorites':
                this.renderFavoritesPage();
                break;
            case 'history':
                this.renderHistoryPage();
                break;
            case 'profile':
                this.renderProfilePage();
                break;
            case 'login':
            case 'register':
                this.clearAuthForms();
                break;
        }
    }

    // Authentication
    handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        if (!email || !password) {
            this.showToast('Harap isi semua field', 'error');
            return;
        }

        if (!this.isValidEmail(email)) {
            this.showToast('Format email tidak valid', 'error');
            return;
        }

        const users = this.getUsers();
        const user = users.find(u => u.email === email && u.password === password);

        if (user) {
            this.currentUser = { id: user.id, name: user.name, email: user.email };
            localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
            this.loadUserData();
            this.updateAuthUI();
            this.updateFavoritesUI();
            this.showToast(`Selamat datang, ${user.name}!`, 'success');
            this.navigateTo('home');
        } else {
            this.showToast('Email atau password salah', 'error');
        }
    }

    handleRegister(e) {
        e.preventDefault();
        const name = document.getElementById('register-name').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const password = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-confirm').value;

        if (!name || !email || !password || !confirmPassword) {
            this.showToast('Harap isi semua field', 'error');
            return;
        }

        if (!this.isValidEmail(email)) {
            this.showToast('Format email tidak valid', 'error');
            return;
        }

        if (password.length < 6) {
            this.showToast('Password minimal 6 karakter', 'error');
            return;
        }

        if (password !== confirmPassword) {
            this.showToast('Konfirmasi password tidak cocok', 'error');
            return;
        }

        const users = this.getUsers();
        if (users.find(u => u.email === email)) {
            this.showToast('Email sudah terdaftar', 'error');
            return;
        }

        const newUser = {
            id: Date.now().toString(),
            name, email, password,
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));

        this.currentUser = { id: newUser.id, name: newUser.name, email: newUser.email };
        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));

        this.updateAuthUI();
        this.updateFavoritesUI();
        this.showToast(`Akun berhasil dibuat! Selamat datang, ${name}!`, 'success');
        this.navigateTo('home');
    }

    logout() {
        this.currentUser = null;
        this.cart = [];
        this.favorites = [];
        this.orderHistory = [];
        this.ratings = {};
        localStorage.removeItem('currentUser');
        localStorage.removeItem('cart');
        localStorage.removeItem('favorites');
        localStorage.removeItem('orderHistory');
        localStorage.removeItem('ratings');
        this.updateAuthUI();
        this.updateCartUI();
        this.updateFavoritesUI();
        this.showToast('Berhasil keluar dari akun', 'info');
        this.navigateTo('home');
    }

    updateAuthUI() {
        const loginLink = document.getElementById('login-link');
        const userMenu = document.getElementById('user-menu');
        const userName = document.getElementById('user-name');

        if (this.currentUser) {
            loginLink.style.display = 'none';
            userMenu.style.display = 'block';
            userName.textContent = this.currentUser.name;
        } else {
            loginLink.style.display = 'flex';
            userMenu.style.display = 'none';
        }
    }

    // API Service
    async fetchAPI(endpoint, cacheKey) {
        const cached = this.cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < 300000) {
            return cached.data;
        }

        try {
            const response = await fetch(`https://www.themealdb.com/api/json/v1/1/${endpoint}`);
            const data = await response.json();
            this.cache.set(cacheKey, { data, timestamp: Date.now() });
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    async getRandomMeals(count = 12) {
        const meals = [];
        for (let i = 0; i < count; i++) {
            try {
                const data = await this.fetchAPI('random.php', `random_${i}_${Math.floor(Date.now() / 300000)}`);
                if (data.meals?.[0]) meals.push(this.formatMeal(data.meals[0]));
            } catch (error) {
                console.error('Error fetching random meal:', error);
            }
        }
        return meals;
    }

    async searchMeals(query) {
        if (!query.trim()) return [];
        try {
            const data = await this.fetchAPI(`search.php?s=${encodeURIComponent(query)}`, `search_${query.toLowerCase()}`);
            return data.meals ? data.meals.map(meal => this.formatMeal(meal)) : [];
        } catch (error) {
            console.error('Search error:', error);
            return [];
        }
    }

    async getMealsByCategory(category) {
        try {
            const data = await this.fetchAPI(`filter.php?c=${encodeURIComponent(category)}`, `category_${category.toLowerCase()}`);
            if (data.meals) {
                const detailedMeals = await Promise.all(
                    data.meals.slice(0, 12).map(meal => this.getMealById(meal.idMeal))
                );
                return detailedMeals.filter(meal => meal !== null);
            }
            return [];
        } catch (error) {
            console.error('Category filter error:', error);
            return [];
        }
    }

    async getMealById(id) {
        try {
            const data = await this.fetchAPI(`lookup.php?i=${id}`, `meal_${id}`);
            return data.meals?.[0] ? this.formatMeal(data.meals[0]) : null;
        } catch (error) {
            console.error('Meal detail error:', error);
            return null;
        }
    }

    async getCategories() {
        try {
            const data = await this.fetchAPI('categories.php', 'categories');
            return data.categories ? data.categories.map(cat => ({
                name: cat.strCategory,
                description: cat.strCategoryDescription
            })) : [];
        } catch (error) {
            console.error('Categories error:', error);
            return [];
        }
    }

    formatMeal(meal) {
        const ingredients = [];
        for (let i = 1; i <= 20; i++) {
            const ingredient = meal[`strIngredient${i}`];
            const measure = meal[`strMeasure${i}`];
            if (ingredient?.trim()) {
                ingredients.push({
                    name: ingredient.trim(),
                    measure: measure?.trim() || ''
                });
            }
        }

        return {
            id: meal.idMeal,
            name: meal.strMeal,
            category: meal.strCategory,
            area: meal.strArea,
            instructions: meal.strInstructions,
            image: meal.strMealThumb,
            ingredients,
            youtube: meal.strYoutube
        };
    }

    // Menu Management
    async loadMenuPage() {
        const menuGrid = document.getElementById('menu-grid');
        const menuLoading = document.getElementById('menu-loading');
        const menuError = document.getElementById('menu-error');
        const menuEmpty = document.getElementById('menu-empty');

        this.showElement(menuLoading);
        this.hideElement(menuGrid);
        this.hideElement(menuError);
        this.hideElement(menuEmpty);

        try {
            await this.loadCategories();
            const meals = await this.getRandomMeals(12);
            
            if (meals.length > 0) {
                this.meals = meals;
                this.renderMeals(meals);
                this.hideElement(menuLoading);
                this.showElement(menuGrid);
            } else {
                this.hideElement(menuLoading);
                this.showElement(menuEmpty);
            }
        } catch (error) {
            console.error('Menu load error:', error);
            this.hideElement(menuLoading);
            this.showElement(menuError);
        }
    }

    async loadCategories() {
        try {
            const categories = await this.getCategories();
            const categoryFilter = document.getElementById('category-filter');
            
            if (categoryFilter && categories.length > 0) {
                categoryFilter.innerHTML = '<option value="">Semua Kategori</option>';
                categories.forEach(category => {
                    const option = document.createElement('option');
                    option.value = category.name;
                    option.textContent = category.name;
                    categoryFilter.appendChild(option);
                });
                this.categories = categories;
            }
        } catch (error) {
            console.error('Categories load error:', error);
        }
    }

    renderMeals(meals) {
        const menuGrid = document.getElementById('menu-grid');
        if (!menuGrid) return;

        menuGrid.innerHTML = meals.map((meal, index) => {
            const isFavorite = this.favorites.some(fav => fav.id === meal.id);
            const rating = this.ratings[meal.id];
            const ratingHtml = rating ? `
                <div class="rating-display">
                    <div class="rating-stars-small">
                        ${Array.from({length: 5}, (_, i) => 
                            `<span class="star ${i < rating.rating ? 'active' : ''}"><i class="fas fa-star"></i></span>`
                        ).join('')}
                    </div>
                    <span class="rating-count">(1)</span>
                </div>
            ` : '';

            return `
                <div class="menu-item" data-id="${meal.id}" style="animation-delay: ${index * 0.1}s">
                    <button class="favorite-btn ${isFavorite ? 'active' : ''}" data-id="${meal.id}">
                        <i class="fas fa-heart"></i>
                    </button>
                    <div class="menu-item-image">
                        <img src="${meal.image}" alt="${meal.name}" loading="lazy">
                    </div>
                    <div class="menu-item-content">
                        <h3 class="menu-item-title">${meal.name}</h3>
                        <p class="menu-item-category">${meal.category}</p>
                        ${ratingHtml}
                        <p class="menu-item-description">${this.truncateText(meal.instructions, 100)}</p>
                        <div class="menu-item-actions">
                            <button class="add-to-cart-btn" data-id="${meal.id}">
                                <i class="fas fa-plus"></i> Tambah
                            </button>
                            <a href="#" class="view-detail-btn" data-id="${meal.id}">
                                Lihat Detail <i class="fas fa-arrow-right"></i>
                            </a>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        this.bindMenuItemEvents();
    }

    bindMenuItemEvents() {
        // Favorite buttons
        document.querySelectorAll('.favorite-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const mealId = e.target.closest('.favorite-btn').dataset.id;
                this.toggleFavorite(mealId);
            });
        });

        // Add to cart buttons
        document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const mealId = e.target.closest('.add-to-cart-btn').dataset.id;
                const meal = this.meals.find(m => m.id === mealId) || await this.getMealById(mealId);
                if (meal) this.addToCart(meal);
            });
        });

        // View detail buttons
        document.querySelectorAll('.view-detail-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const mealId = e.target.closest('.view-detail-btn').dataset.id;
                this.showMealDetail(mealId);
            });
        });

        // Menu item click
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.target.closest('.add-to-cart-btn') || 
                    e.target.closest('.view-detail-btn') || 
                    e.target.closest('.favorite-btn')) return;
                this.showMealDetail(item.dataset.id);
            });
        });
    }

    async showMealDetail(mealId) {
        try {
            const meal = this.meals.find(m => m.id === mealId) || await this.getMealById(mealId);
            if (meal) {
                this.renderMealDetail(meal);
                this.navigateTo('menu-detail');
            }
        } catch (error) {
            console.error('Detail load error:', error);
            this.showToast('Gagal memuat detail menu', 'error');
        }
    }

    renderMealDetail(meal) {
        const detailContainer = document.getElementById('detail-container');
        if (!detailContainer) return;

        const ingredientsHtml = meal.ingredients.map(ing => 
            `<span class="ingredient-tag">${ing.measure} ${ing.name}</span>`
        ).join('');

        const rating = this.ratings[meal.id];
        const ratingHtml = rating ? `
            <div class="rating-display">
                <div class="rating-stars-small">
                    ${Array.from({length: 5}, (_, i) => 
                        `<span class="star ${i < rating.rating ? 'active' : ''}"><i class="fas fa-star"></i></span>`
                    ).join('')}
                </div>
                <span class="rating-count">(1 rating)</span>
            </div>
            ${rating.comment ? `<p class="rating-comment" style="color: var(--light); font-style: italic; margin-top: 0.5rem;">"${rating.comment}"</p>` : ''}
        ` : '';

        detailContainer.innerHTML = `
            <div class="detail-header">
                <button class="back-btn" onclick="app.navigateTo('menu')">
                    <i class="fas fa-arrow-left"></i> Kembali ke Menu
                </button>
            </div>
            <div class="detail-content">
                <div class="detail-image">
                    <img src="${meal.image}" alt="${meal.name}" loading="lazy">
                </div>
                <div class="detail-info">
                    <h1 class="detail-title">${meal.name}</h1>
                    <p class="detail-category">${meal.category} • ${meal.area || 'International'}</p>
                    ${ratingHtml}
                    <p class="detail-description">${meal.instructions}</p>
                    ${meal.ingredients.length > 0 ? `
                        <div class="detail-ingredients">
                            <h3>Bahan-bahan:</h3>
                            <div class="ingredients-list">${ingredientsHtml}</div>
                        </div>
                    ` : ''}
                    <div class="detail-actions">
                        <button class="cta-button" onclick="app.addToCart(${JSON.stringify(meal).replace(/"/g, '&quot;')})">
                            <i class="fas fa-plus"></i> Tambah ke Keranjang
                        </button>
                        <button class="cta-button" onclick="app.showRatingModal('${meal.id}')" style="background: var(--gray); color: var(--white);">
                            <i class="fas fa-star"></i> Beri Rating
                        </button>
                        ${meal.youtube ? `
                            <a href="${meal.youtube}" target="_blank" class="cta-button" style="background: var(--gray); color: var(--white);">
                                <i class="fab fa-youtube"></i> Lihat Video
                            </a>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    async handleSearch(query) {
        if (!query.trim()) {
            this.loadMenuPage();
            return;
        }

        const menuGrid = document.getElementById('menu-grid');
        const menuLoading = document.getElementById('menu-loading');
        const menuError = document.getElementById('menu-error');
        const menuEmpty = document.getElementById('menu-empty');

        this.showElement(menuLoading);
        this.hideElement(menuGrid);
        this.hideElement(menuError);
        this.hideElement(menuEmpty);

        try {
            const meals = await this.searchMeals(query);
            
            if (meals.length > 0) {
                this.meals = meals;
                this.renderMeals(meals);
                this.hideElement(menuLoading);
                this.showElement(menuGrid);
            } else {
                this.hideElement(menuLoading);
                this.showElement(menuEmpty);
            }
        } catch (error) {
            console.error('Search error:', error);
            this.hideElement(menuLoading);
            this.showElement(menuError);
        }
    }

    async handleCategoryFilter(category) {
        const menuGrid = document.getElementById('menu-grid');
        const menuLoading = document.getElementById('menu-loading');
        const menuError = document.getElementById('menu-error');
        const menuEmpty = document.getElementById('menu-empty');

        this.showElement(menuLoading);
        this.hideElement(menuGrid);
        this.hideElement(menuError);
        this.hideElement(menuEmpty);

        try {
            const meals = category ? await this.getMealsByCategory(category) : await this.getRandomMeals(12);
            
            if (meals.length > 0) {
                this.meals = meals;
                this.renderMeals(meals);
                this.hideElement(menuLoading);
                this.showElement(menuGrid);
            } else {
                this.hideElement(menuLoading);
                this.showElement(menuEmpty);
            }
        } catch (error) {
            console.error('Filter error:', error);
            this.hideElement(menuLoading);
            this.showElement(menuError);
        }
    }

    // Favorites Management
    toggleFavorite(mealId) {
        if (!this.currentUser) {
            this.showToast('Silakan login terlebih dahulu', 'error');
            this.navigateTo('login');
            return;
        }

        const existingIndex = this.favorites.findIndex(fav => fav.id === mealId);
        const meal = this.meals.find(m => m.id === mealId);
        
        if (existingIndex > -1) {
            this.favorites.splice(existingIndex, 1);
            this.showToast(`${meal?.name || 'Menu'} dihapus dari favorit`, 'info');
        } else if (meal) {
            this.favorites.push({
                id: meal.id,
                name: meal.name,
                category: meal.category,
                image: meal.image,
                addedAt: new Date().toISOString()
            });
            this.showToast(`${meal.name} ditambahkan ke favorit`, 'success');
        }

        this.saveFavorites();
        this.updateFavoritesUI();
        
        // Update favorite button state
        const favoriteBtn = document.querySelector(`.favorite-btn[data-id="${mealId}"]`);
        if (favoriteBtn) {
            favoriteBtn.classList.toggle('active');
        }
    }

    updateFavoritesUI() {
        // Update favorite buttons in menu
        document.querySelectorAll('.favorite-btn').forEach(btn => {
            const mealId = btn.dataset.id;
            const isFavorite = this.favorites.some(fav => fav.id === mealId);
            btn.classList.toggle('active', isFavorite);
        });
    }

    renderFavoritesPage() {
        const favoritesContent = document.getElementById('favorites-content');
        const favoritesEmpty = document.getElementById('favorites-empty');

        if (this.favorites.length === 0) {
            favoritesContent.style.display = 'none';
            favoritesEmpty.style.display = 'block';
            return;
        }

        favoritesContent.style.display = 'grid';
        favoritesEmpty.style.display = 'none';

        favoritesContent.innerHTML = this.favorites.map(fav => `
            <div class="menu-item" data-id="${fav.id}">
                <button class="favorite-btn active" data-id="${fav.id}">
                    <i class="fas fa-heart"></i>
                </button>
                <div class="menu-item-image">
                    <img src="${fav.image}" alt="${fav.name}" loading="lazy">
                </div>
                <div class="menu-item-content">
                    <h3 class="menu-item-title">${fav.name}</h3>
                    <p class="menu-item-category">${fav.category}</p>
                    <div class="menu-item-actions">
                        <button class="add-to-cart-btn" data-id="${fav.id}">
                            <i class="fas fa-plus"></i> Tambah
                        </button>
                        <a href="#" class="view-detail-btn" data-id="${fav.id}">
                            Lihat Detail <i class="fas fa-arrow-right"></i>
                        </a>
                    </div>
                </div>
            </div>
        `).join('');

        this.bindMenuItemEvents();
    }

    // Cart Management
    addToCart(meal, quantity = 1) {
        if (!this.currentUser) {
            this.showToast('Silakan login terlebih dahulu', 'error');
            this.navigateTo('login');
            return;
        }

        const existingItem = this.cart.find(item => item.id === meal.id);
        
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            this.cart.push({
                id: meal.id,
                name: meal.name,
                category: meal.category,
                image: meal.image,
                quantity: quantity
            });
        }
        
        this.saveCart();
        this.updateCartUI();
        this.showToast(`${meal.name} ditambahkan ke keranjang`, 'success');
        
        // Track analytics
        this.trackEvent('add_to_cart', {
            mealId: meal.id,
            mealName: meal.name,
            category: meal.category,
            quantity: quantity
        });
    }

    removeFromCart(mealId) {
        const index = this.cart.findIndex(item => item.id === mealId);
        if (index > -1) {
            const item = this.cart[index];
            this.cart.splice(index, 1);
            this.saveCart();
            this.updateCartUI();
            this.showToast(`${item.name} dihapus dari keranjang`, 'info');
        }
    }

    updateQuantity(mealId, quantity) {
        const item = this.cart.find(item => item.id === mealId);
        if (item) {
            if (quantity <= 0) {
                this.removeFromCart(mealId);
            } else {
                item.quantity = quantity;
                this.saveCart();
                this.updateCartUI();
            }
        }
    }

    clearCart() {
        this.cart = [];
        this.saveCart();
        this.updateCartUI();
        this.showToast('Keranjang dikosongkan', 'info');
    }

    updateCartUI() {
        const cartCount = document.getElementById('cart-count');
        if (cartCount) {
            const count = this.cart.reduce((total, item) => total + item.quantity, 0);
            cartCount.textContent = count;
            cartCount.style.display = count > 0 ? 'block' : 'none';
        }

        if (this.currentPage === 'cart') {
            this.renderCartPage();
        }
    }

    renderCartPage() {
        const cartContent = document.getElementById('cart-content');
        const cartEmpty = document.getElementById('cart-empty');

        if (this.cart.length === 0) {
            cartContent.style.display = 'none';
            cartEmpty.style.display = 'block';
            return;
        }

        cartContent.style.display = 'block';
        cartEmpty.style.display = 'none';

        const cartItemsHtml = this.cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-image">
                    <img src="${item.image}" alt="${item.name}" loading="lazy">
                </div>
                <div class="cart-item-info">
                    <h3 class="cart-item-title">${item.name}</h3>
                    <p class="cart-item-category">${item.category}</p>
                </div>
                <div class="cart-item-controls">
                    <div class="quantity-controls">
                        <button class="quantity-btn" onclick="app.updateQuantity('${item.id}', ${item.quantity - 1})" ${item.quantity <= 1 ? 'disabled' : ''}>
                            <i class="fas fa-minus"></i>
                        </button>
                        <span class="quantity-display">${item.quantity}</span>
                        <button class="quantity-btn" onclick="app.updateQuantity('${item.id}', ${item.quantity + 1})">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                    <button class="remove-btn" onclick="app.removeFromCart('${item.id}')" title="Hapus dari keranjang">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        const totalItems = this.cart.reduce((total, item) => total + item.quantity, 0);
        const summaryHtml = `
            <div class="cart-summary">
                <div class="cart-total">
                    <span>Total Item:</span>
                    <span>${totalItems} item${totalItems > 1 ? 's' : ''}</span>
                </div>
                <button class="checkout-btn" onclick="app.handleCheckout()">
                    <i class="fas fa-credit-card"></i> Lanjut ke Pembayaran
                </button>
            </div>
        `;

        cartContent.innerHTML = cartItemsHtml + summaryHtml;
    }

    handleCheckout() {
        if (this.cart.length === 0) {
            this.showToast('Keranjang kosong', 'error');
            return;
        }

        // Add to order history
        const order = {
            id: Date.now().toString(),
            items: [...this.cart],
            totalItems: this.cart.reduce((total, item) => total + item.quantity, 0),
            date: new Date().toISOString(),
            status: 'completed'
        };

        this.orderHistory.unshift(order);
        this.saveOrderHistory();

        // Send notification
        this.sendOrderNotification(order);

        const totalItems = order.totalItems;
        this.showToast(`Checkout berhasil! ${totalItems} item dipesan`, 'success');
        
        setTimeout(() => {
            this.clearCart();
        }, 1500);
    }

    // Order History
    renderHistoryPage() {
        const historyContent = document.getElementById('history-content');
        const historyEmpty = document.getElementById('history-empty');

        if (this.orderHistory.length === 0) {
            historyContent.style.display = 'none';
            historyEmpty.style.display = 'block';
            return;
        }

        historyContent.style.display = 'grid';
        historyEmpty.style.display = 'none';

        historyContent.innerHTML = this.orderHistory.map(order => `
            <div class="history-item">
                <div class="history-header">
                    <span class="history-date">${new Date(order.date).toLocaleDateString('id-ID')}</span>
                    <span class="history-status ${order.status}">${order.status === 'completed' ? 'Selesai' : 'Pending'}</span>
                </div>
                <div class="history-items">
                    ${order.items.map(item => `
                        <div class="history-meal">
                            <img src="${item.image}" alt="${item.name}">
                            <span>${item.name} x${item.quantity}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="history-total">Total: ${order.totalItems} item${order.totalItems > 1 ? 's' : ''}</div>
            </div>
        `).join('');
    }

    // Profile Page
    renderProfilePage() {
        const profileName = document.getElementById('profile-name');
        const profileEmail = document.getElementById('profile-email');
        const totalOrders = document.getElementById('total-orders');
        const totalFavorites = document.getElementById('total-favorites');

        if (profileName) profileName.textContent = this.currentUser?.name || 'User';
        if (profileEmail) profileEmail.textContent = this.currentUser?.email || 'email@example.com';
        if (totalOrders) totalOrders.textContent = this.orderHistory.length;
        if (totalFavorites) totalFavorites.textContent = this.favorites.length;
    }

    // Rating System
    bindRatingEvents() {
        // Rating stars
        document.querySelectorAll('.star').forEach(star => {
            star.addEventListener('click', (e) => {
                const rating = parseInt(e.target.closest('.star').dataset.rating);
                this.setRating(rating);
            });
        });

        // Submit rating
        document.getElementById('submit-rating')?.addEventListener('click', () => {
            this.submitRating();
        });

        // Close modal
        document.getElementById('close-rating-modal')?.addEventListener('click', () => {
            this.closeModal();
        });
    }

    showRatingModal(mealId) {
        if (!this.currentUser) {
            this.showToast('Silakan login terlebih dahulu', 'error');
            return;
        }

        const meal = this.meals.find(m => m.id === mealId);
        if (!meal) return;

        const modal = document.getElementById('rating-modal');
        const mealImage = document.getElementById('rating-meal-image');
        const mealName = document.getElementById('rating-meal-name');

        mealImage.src = meal.image;
        mealName.textContent = meal.name;
        modal.dataset.mealId = mealId;

        // Reset rating
        document.querySelectorAll('.star').forEach(star => star.classList.remove('active'));
        document.getElementById('rating-comment').value = '';

        modal.classList.add('show');
    }

    setRating(rating) {
        document.querySelectorAll('.star').forEach((star, index) => {
            star.classList.toggle('active', index < rating);
        });
    }

    submitRating() {
        const modal = document.getElementById('rating-modal');
        const mealId = modal.dataset.mealId;
        const rating = document.querySelectorAll('.star.active').length;
        const comment = document.getElementById('rating-comment').value.trim();

        if (rating === 0) {
            this.showToast('Pilih rating terlebih dahulu', 'error');
            return;
        }

        this.ratings[mealId] = {
            rating,
            comment,
            date: new Date().toISOString()
        };

        this.saveRatings();
        this.showToast('Rating berhasil dikirim!', 'success');
        this.closeModal();

        // Refresh current page if showing menu
        if (this.currentPage === 'menu' || this.currentPage === 'menu-detail') {
            this.loadPageContent(this.currentPage);
        }
    }

    closeModal() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('show');
        });
    }

    // Share System
    bindShareEvents() {
        // Share buttons
        document.querySelectorAll('.share-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const platform = e.target.closest('.share-btn').dataset.platform;
                this.shareApp(platform);
            });
        });

        // Close share modal
        document.getElementById('close-share-modal')?.addEventListener('click', () => {
            this.closeModal();
        });
    }

    showShareModal() {
        const modal = document.getElementById('share-modal');
        modal.classList.add('show');
    }

    shareApp(platform) {
        const url = window.location.href;
        const text = 'Coba website Restoran Modern ini! Menu internasional yang lezat dan mudah dipesan.';
        
        switch (platform) {
            case 'whatsapp':
                window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, '_blank');
                break;
            case 'facebook':
                window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
                break;
            case 'twitter':
                window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
                break;
            case 'copy':
                this.copyToClipboard(url);
                break;
        }
        
        this.closeModal();
    }

    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Link berhasil disalin!', 'success');
        } catch (err) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showToast('Link berhasil disalin!', 'success');
        }
    }

    // Floating Action Button
    initFAB() {
        const fabMain = document.getElementById('fab-main');
        const fabMenu = document.getElementById('fab-menu');

        fabMain?.addEventListener('click', () => {
            fabMain.classList.toggle('active');
            fabMenu.classList.toggle('show');
        });

        // FAB actions
        document.querySelectorAll('.fab-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const action = e.target.closest('.fab-item').dataset.action;
                this.handleFABAction(action);
                this.closeFAB();
            });
        });
    }

    handleFABAction(action) {
        switch (action) {
            case 'scroll-top':
                window.scrollTo({ top: 0, behavior: 'smooth' });
                break;
            case 'toggle-theme':
                this.toggleTheme();
                break;
            case 'random-meal':
                this.showRandomMeal();
                break;
            case 'share-app':
                this.showShareModal();
                break;
        }
    }

    closeFAB() {
        const fabMain = document.getElementById('fab-main');
        const fabMenu = document.getElementById('fab-menu');
        
        fabMain?.classList.remove('active');
        fabMenu?.classList.remove('show');
    }

    async showRandomMeal() {
        try {
            const meals = await this.getRandomMeals(1);
            if (meals.length > 0) {
                this.showMealDetail(meals[0].id);
            }
        } catch (error) {
            this.showToast('Gagal memuat menu random', 'error');
        }
    }

    toggleTheme() {
        const themes = ['default', 'blue', 'green', 'purple', 'red'];
        const currentIndex = themes.indexOf(this.currentTheme);
        const nextIndex = (currentIndex + 1) % themes.length;
        
        this.currentTheme = themes[nextIndex];
        document.body.className = this.currentTheme !== 'default' ? `theme-${this.currentTheme}` : '';
        
        localStorage.setItem('theme', this.currentTheme);
        this.showToast(`Tema ${this.currentTheme} diterapkan`, 'info');
    }

    // PWA Features
    initPWA() {
        // Check if app is already installed
        if (window.matchMedia('(display-mode: standalone)').matches) {
            console.log('App is running in standalone mode');
            return;
        }

        // Listen for beforeinstallprompt event
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallButton();
        });

        // Listen for app installed event
        window.addEventListener('appinstalled', () => {
            console.log('PWA was installed');
            this.hideInstallButton();
            this.showToast('App berhasil diinstall!', 'success');
        });
    }

    showInstallButton() {
        let installBtn = document.getElementById('install-btn');
        if (!installBtn) {
            installBtn = document.createElement('button');
            installBtn.id = 'install-btn';
            installBtn.className = 'install-btn';
            installBtn.innerHTML = '<i class="fas fa-download"></i>Install App';
            installBtn.addEventListener('click', () => this.installApp());
            document.body.appendChild(installBtn);
        }
        installBtn.style.display = 'block';
    }

    hideInstallButton() {
        const installBtn = document.getElementById('install-btn');
        if (installBtn) {
            installBtn.style.display = 'none';
        }
    }

    async installApp() {
        if (this.deferredPrompt) {
            this.deferredPrompt.prompt();
            const { outcome } = await this.deferredPrompt.userChoice;
            
            if (outcome === 'accepted') {
                console.log('User accepted the install prompt');
            } else {
                console.log('User dismissed the install prompt');
            }
            
            this.deferredPrompt = null;
            this.hideInstallButton();
        }
    }

    // Notification System
    initNotifications() {
        // Check if notifications are supported
        if (!('Notification' in window)) {
            return;
        }

        // Check current permission status
        if (Notification.permission === 'default') {
            // Show notification banner after 5 seconds
            setTimeout(() => {
                this.showNotificationBanner();
            }, 5000);
        }
    }

    showNotificationBanner() {
        const banner = document.getElementById('notification-banner');
        if (banner) {
            banner.style.display = 'block';
            
            // Bind events
            document.getElementById('allow-notifications')?.addEventListener('click', () => {
                this.requestNotificationPermission();
                this.hideNotificationBanner();
            });
            
            document.getElementById('deny-notifications')?.addEventListener('click', () => {
                this.hideNotificationBanner();
                localStorage.setItem('notificationsDenied', 'true');
            });
        }
    }

    hideNotificationBanner() {
        const banner = document.getElementById('notification-banner');
        if (banner) {
            banner.style.display = 'none';
        }
    }

    async requestNotificationPermission() {
        try {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                this.showToast('Notifikasi diaktifkan!', 'success');
                this.sendWelcomeNotification();
            }
        } catch (error) {
            console.error('Error requesting notification permission:', error);
        }
    }

    sendWelcomeNotification() {
        if (Notification.permission === 'granted') {
            new Notification('Selamat datang di Restoran Modern!', {
                body: 'Terima kasih telah mengaktifkan notifikasi. Kami akan memberi tahu Anda tentang menu terbaru.',
                icon: '/favicon.ico',
                badge: '/favicon.ico'
            });
        }
    }

    sendOrderNotification(orderDetails) {
        if (Notification.permission === 'granted') {
            new Notification('Pesanan Berhasil!', {
                body: `${orderDetails.totalItems} item telah dipesan. Terima kasih!`,
                icon: '/favicon.ico',
                badge: '/favicon.ico'
            });
        }
    }

    // Scroll Progress Bar
    initScrollProgress() {
        // Create progress bar
        const progressBar = document.createElement('div');
        progressBar.className = 'scroll-progress';
        progressBar.id = 'scroll-progress';
        document.body.appendChild(progressBar);

        // Update progress on scroll
        window.addEventListener('scroll', () => {
            const scrollTop = window.pageYOffset;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const scrollPercent = (scrollTop / docHeight) * 100;
            
            progressBar.style.width = scrollPercent + '%';
        });
    }

    // Back to Top Button
    initBackToTop() {
        // Create back to top button
        const backToTop = document.createElement('button');
        backToTop.className = 'back-to-top';
        backToTop.id = 'back-to-top';
        backToTop.innerHTML = '<i class="fas fa-arrow-up"></i>';
        backToTop.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        document.body.appendChild(backToTop);

        // Show/hide based on scroll position
        window.addEventListener('scroll', () => {
            if (window.pageYOffset > 300) {
                backToTop.classList.add('show');
            } else {
                backToTop.classList.remove('show');
            }
        });
    }

    // Search Suggestions
    initSearchSuggestions() {
        const searchInput = document.getElementById('search-input');
        if (!searchInput) return;

        // Create suggestions container
        const suggestions = document.createElement('div');
        suggestions.className = 'search-suggestions';
        suggestions.id = 'search-suggestions';
        searchInput.parentNode.appendChild(suggestions);

        // Show suggestions on focus
        searchInput.addEventListener('focus', () => {
            if (!searchInput.value.trim()) {
                this.showPopularSearches();
            }
        });

        // Hide suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-box')) {
                suggestions.style.display = 'none';
            }
        });
    }

    showPopularSearches() {
        const suggestions = document.getElementById('search-suggestions');
        if (!suggestions) return;

        suggestions.innerHTML = this.popularSearches.map(term => `
            <div class="search-suggestion" data-term="${term}">
                <i class="fas fa-search"></i>
                ${term}
            </div>
        `).join('');

        // Bind click events
        suggestions.querySelectorAll('.search-suggestion').forEach(item => {
            item.addEventListener('click', (e) => {
                const term = e.target.closest('.search-suggestion').dataset.term;
                document.getElementById('search-input').value = term;
                this.handleSearch(term);
                suggestions.style.display = 'none';
            });
        });

        suggestions.style.display = 'block';
    }

    // Online/Offline Status
    checkOnlineStatus() {
        const updateOnlineStatus = () => {
            const offlineIndicator = this.getOrCreateOfflineIndicator();
            
            if (navigator.onLine) {
                offlineIndicator.style.display = 'none';
                if (this.wasOffline) {
                    this.showToast('Koneksi internet kembali normal', 'success');
                    this.wasOffline = false;
                }
            } else {
                offlineIndicator.style.display = 'block';
                offlineIndicator.textContent = 'Tidak ada koneksi internet';
                this.wasOffline = true;
            }
        };

        window.addEventListener('online', updateOnlineStatus);
        window.addEventListener('offline', updateOnlineStatus);
        updateOnlineStatus();
    }

    getOrCreateOfflineIndicator() {
        let indicator = document.getElementById('offline-indicator');
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'offline-indicator';
            indicator.className = 'offline-indicator';
            document.body.appendChild(indicator);
        }
        return indicator;
    }

    // Analytics (Simple Event Tracking)
    trackEvent(eventName, eventData = {}) {
        // Simple analytics tracking
        const event = {
            name: eventName,
            data: eventData,
            timestamp: new Date().toISOString(),
            user: this.currentUser?.id || 'anonymous'
        };
        
        console.log('Analytics Event:', event);
        
        // Store in localStorage for demo purposes
        const events = JSON.parse(localStorage.getItem('analytics') || '[]');
        events.push(event);
        localStorage.setItem('analytics', JSON.stringify(events.slice(-100))); // Keep last 100 events
    }

    // Data Management
    loadUserData() {
        if (this.currentUser) {
            this.loadCart();
            this.loadFavorites();
            this.loadOrderHistory();
            this.loadRatings();
        }
    }

    loadFavorites() {
        const saved = localStorage.getItem('favorites');
        if (saved) {
            this.favorites = JSON.parse(saved);
        }
    }

    saveFavorites() {
        localStorage.setItem('favorites', JSON.stringify(this.favorites));
    }

    loadOrderHistory() {
        const saved = localStorage.getItem('orderHistory');
        if (saved) {
            this.orderHistory = JSON.parse(saved);
        }
    }

    saveOrderHistory() {
        localStorage.setItem('orderHistory', JSON.stringify(this.orderHistory));
    }

    loadRatings() {
        const saved = localStorage.getItem('ratings');
        if (saved) {
            this.ratings = JSON.parse(saved);
        }
    }

    saveRatings() {
        localStorage.setItem('ratings', JSON.stringify(this.ratings));
    }

    loadTheme() {
        const saved = localStorage.getItem('theme');
        if (saved) {
            this.currentTheme = saved;
            document.body.className = this.currentTheme !== 'default' ? `theme-${this.currentTheme}` : '';
        }
    }

    clearAllData() {
        if (confirm('Yakin ingin menghapus semua data? Tindakan ini tidak dapat dibatalkan.')) {
            this.favorites = [];
            this.orderHistory = [];
            this.ratings = {};
            this.cart = [];
            
            localStorage.removeItem('favorites');
            localStorage.removeItem('orderHistory');
            localStorage.removeItem('ratings');
            localStorage.removeItem('cart');
            
            this.updateCartUI();
            this.updateFavoritesUI();
            this.showToast('Semua data berhasil dihapus', 'success');
            
            if (this.currentPage === 'profile') {
                this.renderProfilePage();
            }
        }
    }

    // Utility Methods
    loadUser() {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
        }
    }

    loadCart() {
        const savedCart = localStorage.getItem('cart');
        if (savedCart) {
            this.cart = JSON.parse(savedCart);
        }
    }

    saveCart() {
        localStorage.setItem('cart', JSON.stringify(this.cart));
    }

    getUsers() {
        const users = localStorage.getItem('users');
        return users ? JSON.parse(users) : [];
    }

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    clearAuthForms() {
        document.getElementById('login-form')?.reset();
        document.getElementById('register-form')?.reset();
    }

    truncateText(text, maxLength) {
        if (!text) return '';
        return text.length <= maxLength ? text : text.substring(0, maxLength) + '...';
    }

    showElement(element) {
        if (element) element.style.display = 'block';
    }

    hideElement(element) {
        if (element) element.style.display = 'none';
    }

    showToast(message, type = 'info') {
        const toast = document.getElementById('toast');
        const toastIcon = toast.querySelector('.toast-icon');
        const toastMessage = toast.querySelector('.toast-message');

        let iconClass = 'fas fa-info-circle';
        if (type === 'success') iconClass = 'fas fa-check-circle';
        else if (type === 'error') iconClass = 'fas fa-exclamation-circle';
        else if (type === 'warning') iconClass = 'fas fa-exclamation-triangle';

        toastIcon.className = `toast-icon ${iconClass}`;
        toastMessage.textContent = message;
        toast.className = `toast ${type} show`;

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new RestaurantApp();
});