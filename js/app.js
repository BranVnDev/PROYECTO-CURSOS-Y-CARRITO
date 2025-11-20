// Prevent double-initialization when the script is included more than once
if (window.__cartInitDone) {
	console.warn('Cart script already initialized — skipping duplicate initialization.');
} else {
	window.__cartInitDone = true;

	// Cart functionality with localStorage persistence
	// Elements
	const agregarBtns = document.querySelectorAll('.agregar-carrito');
	const carritoEl = document.getElementById('carrito');
	const listaCarritoBody = document.querySelector('#lista-carrito tbody');
	const contadorCarrito = document.getElementById('contador-carrito');
	const vaciarBtn = document.getElementById('vaciar-carrito');
	const pagarBtn = document.getElementById('pagar-carrito');
	const mensajeCompra = document.getElementById('mensaje-compra');
	const carritoContainer = document.querySelector('.carrito-container');

	// Cart state
	let cart = [];

	// Helpers: localStorage key
	const STORAGE_KEY = 'mi_carrito_v1';

	function saveCart() {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
	}

	function loadCart() {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			cart = raw ? JSON.parse(raw) : [];
		} catch (e) {
			console.error('Error loading cart from localStorage', e);
			cart = [];
		}
	}

	function getProductDataFromCard(button) {
		const card = button.closest('.card');
		if (!card) return null;
		const id = button.getAttribute('data-id');
		const img = card.querySelector('img.imagen-curso')?.getAttribute('src') || '';
		const nombre = card.querySelector('.info-card h4')?.textContent?.trim() || 'Producto';
		// price is shown in the .precio paragraph; take the last $xx text
		const precioText = card.querySelector('.precio')?.textContent || '';
		// extract first number-like value (e.g., $15)
		const match = precioText.match(/\$\s*([\d\.]+)/);
		const precio = match ? parseFloat(match[1]) : 0;
		return { id, img, nombre, precio };
	}

	function addToCart(product) {
		const existing = cart.find(item => item.id === product.id);
		if (existing) {
			existing.cantidad += 1;
		} else {
			cart.push({ ...product, cantidad: 1 });
		}
		saveCart();
		renderCart();
	}

	function removeFromCart(id) {
		cart = cart.filter(item => item.id !== id);
		saveCart();
		renderCart();
	}

	function changeQuantity(id, nuevaCantidad) {
		const item = cart.find(i => i.id === id);
		if (!item) return;
		item.cantidad = Math.max(0, Math.floor(nuevaCantidad));
		if (item.cantidad === 0) removeFromCart(id);
		else {
			saveCart();
			renderCart();
		}
	}

	function emptyCart() {
		cart = [];
		saveCart();
		renderCart();
	}

	function payCart() {
		if (cart.length === 0) {
			showMessage('No hay productos en el carrito', 'error');
			return;
		}
		// Simple pay flow: clear cart and show message
		const total = cart.reduce((s, it) => s + it.precio * it.cantidad, 0);
		emptyCart();
		showMessage(`Gracias por tu compra. Total: $${total.toFixed(2)}`);
	}

	function showMessage(text, type = 'success') {
		if (!mensajeCompra) return;
		mensajeCompra.textContent = text;
		mensajeCompra.className = `mensaje-compra ${type}`;
		setTimeout(() => {
			mensajeCompra.textContent = '';
			mensajeCompra.className = 'mensaje-compra';
		}, 4000);
	}

	function renderCart() {
		if (!listaCarritoBody) return;
		// Clear table body
		listaCarritoBody.innerHTML = '';
		if (cart.length === 0) {
			if (contadorCarrito) contadorCarrito.textContent = '0';
			return;
		}

		// Populate rows
		cart.forEach(item => {
			const tr = document.createElement('tr');

			const tdImg = document.createElement('td');
			const img = document.createElement('img');
			img.src = item.img;
			img.style.width = '60px';
			tdImg.appendChild(img);

			const tdNombre = document.createElement('td');
			tdNombre.textContent = item.nombre;

			const tdPrecio = document.createElement('td');
			tdPrecio.textContent = `$${item.precio.toFixed(2)}`;

			const tdCantidad = document.createElement('td');
			const inputCantidad = document.createElement('input');
			inputCantidad.type = 'number';
			inputCantidad.min = '1';
			inputCantidad.value = item.cantidad;
			inputCantidad.style.width = '60px';
			inputCantidad.addEventListener('change', (e) => {
				const val = parseInt(e.target.value, 10) || 1;
				changeQuantity(item.id, val);
			});
			tdCantidad.appendChild(inputCantidad);

			const tdSubtotal = document.createElement('td');
			tdSubtotal.textContent = `$${(item.precio * item.cantidad).toFixed(2)}`;

			const tdRemove = document.createElement('td');
			const removeLink = document.createElement('a');
			removeLink.href = '#';
			removeLink.textContent = 'X';
			removeLink.addEventListener('click', (e) => {
				e.preventDefault();
				removeFromCart(item.id);
			});
			tdRemove.appendChild(removeLink);

			tr.appendChild(tdImg);
			tr.appendChild(tdNombre);
			tr.appendChild(tdPrecio);
			tr.appendChild(tdCantidad);
			tr.appendChild(tdSubtotal);
			tr.appendChild(tdRemove);

			listaCarritoBody.appendChild(tr);
		});

		// update counter (sum of quantities)
		const totalCantidad = cart.reduce((s, it) => s + it.cantidad, 0);
		if (contadorCarrito) contadorCarrito.textContent = totalCantidad;
	}

	// Toggle cart visibility when clicking cart icon
	function setupCartToggle() {
		if (!carritoEl || !carritoContainer) return;
		// Toggle .open on the parent .submenu so CSS controls visibility
		const submenu = carritoContainer.closest('.submenu');
		if (!submenu) return;
		// Ensure not open initially
		submenu.classList.remove('open');
		carritoContainer.addEventListener('click', (e) => {
			e.preventDefault();
			submenu.classList.toggle('open');
		});
		// Close when clicking outside
		document.addEventListener('click', (e) => {
			if (!submenu.contains(e.target)) {
				submenu.classList.remove('open');
			}
		});
	}

	function setupEventListeners() {
		// Use event delegation for add-to-cart buttons to avoid duplicated listeners
		document.addEventListener('click', function delegatedAdd(e) {
			const target = e.target;
			if (target && target.matches && target.matches('.agregar-carrito')) {
				e.preventDefault();
				const data = getProductDataFromCard(target);
				if (!data) return;
				addToCart(data);
				showMessage('Producto agregado al carrito');
			}
		});

		// Empty cart
		if (vaciarBtn) {
			vaciarBtn.addEventListener('click', (e) => {
				e.preventDefault();
				if (cart.length === 0) return;
				if (!confirm('¿Vaciar el carrito?')) return;
				emptyCart();
				showMessage('Carrito vaciado');
			});
		}

		// Pay
		if (pagarBtn) {
			pagarBtn.addEventListener('click', (e) => {
				e.preventDefault();
				payCart();
			});
		}
	}

	// Init
	function init() {
		loadCart();
		setupCartToggle();
		setupEventListeners();
		renderCart();
	}

	// Run init when DOM is ready
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
}

