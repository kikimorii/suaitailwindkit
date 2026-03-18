class DropdownManager {
	constructor() {
		this.dropdowns = new Map(); // Используем Map для быстрого доступа
		this.portalContainer = null;
		this.init();
	}

	init() {
		// Создаем контейнер-порта
		this.createPortalContainer();

		// Находим все dropdown'ы
		const dropdownToggles = document.querySelectorAll('.dropdown-toggle');

		dropdownToggles.forEach((toggle) => {
			const dropdown = toggle.closest('.dropdown');
			const originalMenu = dropdown.querySelector('.dropdown-menu');

			if (!originalMenu) return;

			// Создаем клон меню для портала
			const portalMenu = originalMenu.cloneNode(true);
			portalMenu.classList.add('dropdown-portal');
			portalMenu.style.display = 'none';
			portalMenu.dataset.dropdownId = this.generateId();

			// Сохраняем ссылку на оригинальное меню в дата-атрибуте
			toggle.dataset.dropdownId = portalMenu.dataset.dropdownId;

			// Скрываем оригинальное меню
			originalMenu.style.display = 'none';

			// Добавляем в портал
			this.portalContainer.appendChild(portalMenu);

			// Сохраняем в Map
			this.dropdowns.set(portalMenu.dataset.dropdownId, {
				toggle,
				originalMenu,
				portalMenu,
				dropdown,
			});

			// Добавляем обработчики
			this.addEventListeners(toggle, portalMenu);
		});

		// Добавляем глобальные обработчики
		this.addGlobalListeners();
	}

	createPortalContainer() {
		// Удаляем старый портал если есть
		if (this.portalContainer) {
			this.portalContainer.remove();
		}

		this.portalContainer = document.createElement('div');
		this.portalContainer.className = 'dropdown-portal-container';
		Object.assign(this.portalContainer.style, {
			position: 'fixed',
			top: '0',
			left: '0',
			width: '0',
			height: '0',
			zIndex: '9999',
			pointerEvents: 'none',
		});
		document.body.appendChild(this.portalContainer);
	}

	generateId() {
		return 'dropdown-' + Math.random().toString(36).substr(2, 9);
	}

	addEventListeners(toggle, portalMenu) {
		// Клик по кнопке
		toggle.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			this.toggleDropdown(toggle, portalMenu);
		});

		// Клик внутри меню
		portalMenu.addEventListener('click', (e) => {
			e.stopPropagation();
		});

		// Управление с клавиатуры
		toggle.addEventListener('keydown', (e) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				this.toggleDropdown(toggle, portalMenu);
			} else if (e.key === 'Escape') {
				this.closeDropdown(toggle, portalMenu);
			}
		});
	}

	addGlobalListeners() {
		// Клик по документу
		document.addEventListener(
			'click',
			(e) => {
				this.handleDocumentClick(e);
			},
			true,
		); // Используем capture phase для гарантии

		// Клавиша Escape
		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') {
				this.closeAllDropdowns();
			}
		});

		// При изменении размера окна
		window.addEventListener('resize', () => {
			this.repositionAllDropdowns();
		});

		// При скролле
		window.addEventListener('scroll', () => {
			this.repositionAllDropdowns();
		});
	}

	toggleDropdown(toggle, portalMenu) {
		const isOpen = portalMenu.style.display === 'flex';

		// Закрываем все другие dropdown'ы
		if (!isOpen) {
			this.closeAllDropdowns();
			this.openDropdown(toggle, portalMenu);
		} else {
			this.closeDropdown(toggle, portalMenu);
		}
	}

	openDropdown(toggle, portalMenu) {
		// Позиционируем меню
		this.positionMenu(toggle, portalMenu);

		// Показываем меню
		portalMenu.style.display = 'flex';
		portalMenu.classList.add('show');
		toggle.setAttribute('aria-expanded', 'true');

		// Добавляем активный класс для стилей
		toggle.classList.add('dropdown-active');

		// Фокус на первый элемент для доступности
		setTimeout(() => {
			const firstItem = portalMenu.querySelector('.dropdown-item');
			if (firstItem) {
				firstItem.tabIndex = 0;
				firstItem.focus();
			}
		}, 10);
	}

	positionMenu(toggle, portalMenu) {
		const toggleRect = toggle.getBoundingClientRect();
		const menuRect = portalMenu.getBoundingClientRect();
		const viewportWidth = window.innerWidth;
		const viewportHeight = window.innerHeight;
		const scrollY = window.scrollY;
		const scrollX = window.scrollX;

		// Получаем родительский контейнер dropdown
		const dropdownContainer = toggle.closest('.dropdown');
		const containerRect = dropdownContainer.getBoundingClientRect();

		// Константа для отступа между кнопкой и меню
		const DROPDOWN_GAP = 10; // Отступ 10px

		// Рассчитываем доступное пространство внутри контейнера
		const spaceOnRight = viewportWidth - toggleRect.right;
		const spaceOnLeft = toggleRect.left;

		// Пространство снизу с учетом контейнера
		const spaceBelow = viewportHeight - containerRect.bottom - DROPDOWN_GAP;
		const spaceAbove = containerRect.top - DROPDOWN_GAP;

		// Определяем горизонтальное выравнивание относительно контейнера
		let left;
		let horizontalAlign = 'left';

		// Выравниваем меню по левому краю toggle внутри контейнера
		const toggleLeftRelativeToContainer = toggleRect.left - containerRect.left;

		// Проверяем, помещается ли меню справа внутри viewport
		const menuWidth = menuRect.width;
		const maxRight = toggleRect.right + menuWidth;

		if (maxRight <= viewportWidth) {
			// Помещается справа - выравниваем по левому краю кнопки
			left = containerRect.left + toggleLeftRelativeToContainer;
			horizontalAlign = 'left';
		} else if (toggleRect.left - menuWidth >= 0) {
			// Помещается слева - выравниваем по правому краю кнопки
			left =
				containerRect.left +
				toggleLeftRelativeToContainer -
				menuWidth +
				toggleRect.width;
			horizontalAlign = 'right';
		} else {
			// Не помещается ни справа, ни слева - центрируем относительно контейнера
			left = Math.max(
				0,
				containerRect.left + (containerRect.width - menuWidth) / 2,
			);
			horizontalAlign = 'center';
		}

		// Определяем вертикальное выравнивание
		let top;
		let verticalAlign = 'bottom';

		// Сначала пробуем показать под контейнером
		if (spaceBelow >= menuRect.height) {
			// Хватает места снизу - показываем под контейнером
			top = containerRect.bottom + scrollY + DROPDOWN_GAP;
			verticalAlign = 'bottom';
		} else if (spaceAbove >= menuRect.height) {
			// Хватает места сверху - показываем над контейнером
			top = containerRect.top + scrollY - menuRect.height - DROPDOWN_GAP;
			verticalAlign = 'top';
		} else {
			// Не хватает места сверху и снизу
			// Показываем там, где больше места
			if (spaceBelow >= spaceAbove) {
				top = containerRect.bottom + scrollY + DROPDOWN_GAP;
				verticalAlign = 'bottom';
			} else {
				top = containerRect.top + scrollY - menuRect.height - DROPDOWN_GAP;
				verticalAlign = 'top';
			}

			// Если меню все равно не помещается, корректируем его высоту
			if (
				verticalAlign === 'bottom' &&
				top + menuRect.height > scrollY + viewportHeight
			) {
				const maxHeight = scrollY + viewportHeight - top - DROPDOWN_GAP;
				portalMenu.style.maxHeight = `${maxHeight}px`;
				portalMenu.style.overflowY = 'auto';
			} else if (verticalAlign === 'top' && top < scrollY) {
				const maxHeight = containerRect.top + scrollY - scrollY - DROPDOWN_GAP;
				portalMenu.style.maxHeight = `${maxHeight}px`;
				portalMenu.style.overflowY = 'auto';
				top = scrollY + DROPDOWN_GAP;
			}
		}

		// Гарантируем, что меню не выйдет за границы viewport
		left = Math.max(
			DROPDOWN_GAP,
			Math.min(left, viewportWidth - menuWidth - DROPDOWN_GAP),
		);
		top = Math.max(
			scrollY + DROPDOWN_GAP,
			Math.min(top, scrollY + viewportHeight - menuRect.height - DROPDOWN_GAP),
		);

		// Добавляем классы для CSS-стилизации в зависимости от положения
		portalMenu.classList.remove(
			'dropdown-left',
			'dropdown-right',
			'dropdown-center',
			'dropdown-top',
			'dropdown-bottom',
		);
		portalMenu.classList.add(
			`dropdown-${horizontalAlign}`,
			`dropdown-${verticalAlign}`,
		);

		// Сохраняем данные о позиции для CSS
		portalMenu.dataset.positionHorizontal = horizontalAlign;
		portalMenu.dataset.positionVertical = verticalAlign;

		// Применяем стили - теперь меню позиционируется абсолютно
		Object.assign(portalMenu.style, {
			position: 'absolute',
			left: `${left - scrollX}px`,
			top: `${top - scrollY}px`,
			zIndex: '10000',
			pointerEvents: 'all',
			opacity: '1',
			transform: 'translateY(0)',
			minWidth: `${toggleRect.width}px`,
			marginTop: '0',
		});

		// Добавляем стрелку-указатель (опционально, через CSS)
		this.addDropdownArrow(
			toggle,
			portalMenu,
			horizontalAlign,
			verticalAlign,
			containerRect,
		);
	}

	addDropdownArrow(
		toggle,
		portalMenu,
		horizontalAlign,
		verticalAlign,
		containerRect,
	) {
		// Удаляем старую стрелку если есть
		const oldArrow = portalMenu.querySelector('.dropdown-arrow');
		if (oldArrow) oldArrow.remove();

		// Создаем стрелку
		const arrow = document.createElement('div');
		arrow.className = 'dropdown-arrow';

		// Позиционируем стрелку в зависимости от положения меню
		if (verticalAlign === 'bottom') {
			// Меню снизу - стрелка сверху
			arrow.style.top = '-6px';
			// Вычисляем позицию стрелки относительно контейнера
			const toggleCenter =
				toggle.getBoundingClientRect().left + toggle.offsetWidth / 2;
			const arrowPosition =
				toggleCenter - (containerRect.left + parseFloat(portalMenu.style.left));

			if (horizontalAlign === 'left') {
				arrow.style.left = `${Math.min(
					Math.max(10, arrowPosition),
					portalMenu.offsetWidth - 20,
				)}px`;
			} else if (horizontalAlign === 'right') {
				arrow.style.right = '20px';
			} else {
				arrow.style.left = '50%';
				arrow.style.transform = 'translateX(-50%)';
			}
		} else if (verticalAlign === 'top') {
			// Меню сверху - стрелка снизу
			arrow.style.bottom = '-6px';
			const toggleCenter =
				toggle.getBoundingClientRect().left + toggle.offsetWidth / 2;
			const arrowPosition =
				toggleCenter - (containerRect.left + parseFloat(portalMenu.style.left));

			if (horizontalAlign === 'left') {
				arrow.style.left = `${Math.min(
					Math.max(10, arrowPosition),
					portalMenu.offsetWidth - 20,
				)}px`;
			} else if (horizontalAlign === 'right') {
				arrow.style.right = '20px';
			} else {
				arrow.style.left = '50%';
				arrow.style.transform = 'translateX(-50%)';
			}
		}

		portalMenu.appendChild(arrow);
	}

	closeDropdown(toggle, portalMenu) {
		portalMenu.style.display = 'none';
		portalMenu.classList.remove('show');
		toggle.setAttribute('aria-expanded', 'false');
		toggle.classList.remove('dropdown-active');

		// Сбрасываем ограничения высоты
		portalMenu.style.maxHeight = '';
		portalMenu.style.overflowY = '';
	}

	closeAllDropdowns() {
		this.dropdowns.forEach(({ toggle, portalMenu }) => {
			this.closeDropdown(toggle, portalMenu);
		});
	}

	repositionAllDropdowns() {
		this.dropdowns.forEach(({ toggle, portalMenu }) => {
			if (portalMenu.style.display === 'flex') {
				this.positionMenu(toggle, portalMenu);
			}
		});
	}

	handleDocumentClick(e) {
		let clickedInside = false;

		this.dropdowns.forEach(({ toggle, portalMenu }) => {
			if (toggle.contains(e.target) || portalMenu.contains(e.target)) {
				clickedInside = true;
			}
		});

		if (!clickedInside) {
			this.closeAllDropdowns();
		}
	}

	// Метод для обновления при динамическом добавлении dropdown'ов
	update() {
		// Закрываем все
		this.closeAllDropdowns();

		// Удаляем старый портал
		if (this.portalContainer) {
			this.portalContainer.remove();
		}

		// Переинициализируем
		this.dropdowns.clear();
		this.portalContainer = null;
		this.init();
	}

	// Деструктор для очистки
	destroy() {
		this.closeAllDropdowns();

		if (this.portalContainer) {
			this.portalContainer.remove();
		}

		// Удаляем глобальные обработчики
		document.removeEventListener('click', this.handleDocumentClick);
		document.removeEventListener('keydown', this.handleKeydown);
		window.removeEventListener('resize', this.handleResize);
		window.removeEventListener('scroll', this.handleScroll);

		this.dropdowns.clear();
	}
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
	window.dropdownManager = new DropdownManager();
	document.querySelectorAll('[data-news-scroll]').forEach((button) => {
		button.addEventListener('click', function () {
			const direction = this.dataset.newsScroll;
			const newsSection = this.closest('.news');
			const cardsList = newsSection?.querySelector('.news-cards_list');
			const firstCard = newsSection?.querySelector('.news-card');

			if (!cardsList || !firstCard) return;

			// Используем offsetWidth для получения текущей ширины
			const cardWidth = firstCard.offsetWidth;
			const gap = 12; // gap-3 = 12px
			const scrollAmount = cardWidth + gap;

			cardsList.scrollBy({
				left: direction === 'prev' ? -scrollAmount : scrollAmount,
				behavior: 'smooth',
			});
		});
	});

	// Горизонтальная прокрутка колесом мыши
	document.querySelectorAll('.news-cards_list').forEach((cardsList) => {
		cardsList.addEventListener(
			'wheel',
			function (e) {
				if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
					e.preventDefault();
					this.scrollBy({ left: e.deltaY, behavior: 'smooth' });
				}
			},
			{ passive: false },
		);
	});

	document.querySelectorAll('.cards-title_switch').forEach((switchContainer) => {
		const buttons = switchContainer.querySelectorAll('button');
		const component = switchContainer.closest('.cards');
		const lists = component.querySelectorAll('.cards-content_list');

		// Получаем максимальное количество элементов из data-атрибута компонента
		// По умолчанию 4
		const maxItems = parseInt(component.dataset.maxItems) || 4;

		// Для каждой кнопки находим соответствующий список по data-target
		buttons.forEach((btn, idx) => {
			// Получаем индекс списка из data-target или используем индекс кнопки
			const targetIndex = btn.dataset.target ? parseInt(btn.dataset.target) : idx;
			const targetList = lists[targetIndex];

			if (!targetList) return; // Если список не найден, пропускаем

			btn.addEventListener('click', function () {
				// Активируем кнопку
				buttons.forEach((b) => {
					b.classList.remove('active');
				});
				this.classList.add('active');

				// Показываем все списки нужным образом
				lists.forEach((list, i) => {
					if (i === targetIndex) {
						list.style.display = 'grid';
						processList(list, maxItems);
					} else {
						list.style.display = 'none';
					}
				});
			});
		});

		// Запускаем первую активную кнопку
		const activeButton = component.querySelector('button.active') || buttons[0];
		if (activeButton) {
			activeButton.click();
		}
	});

	let currentModal = null;

	function closeCurrentModal() {
		if (currentModal) {
			currentModal.remove();
			currentModal = null;
			document.body.style.overflow = '';
		}
	}

	document.querySelectorAll('.projects_wrapper').forEach((wrapper) => {
		const projectButtons = wrapper.querySelectorAll('.projects-list_item button');
		const projectContents = wrapper.querySelectorAll('.projects-content > div');
		const projectsContent = wrapper.querySelector('.projects-content');
		const projectsList = wrapper.querySelector('.projects-list');

		if (!projectButtons.length || !projectContents.length || !projectsContent)
			return;

		let activeProjectId = null;
		let scrollTimeout = null;
		let isScrolling = false;

		function switchProject(
			projectId,
			isInitial = false,
			isFromScroll = false,
			snapToElement = false,
		) {
			// Обновление активной кнопки
			projectButtons.forEach((button) => {
				button.classList.remove('active');
			});

			// Скрытие всех контентов
			projectContents.forEach((content) => {
				content.classList.add('hidden');
			});

			const targetButton = wrapper.querySelector(
				`button[data-project-id="${projectId}"]`,
			);
			const targetContent = wrapper.querySelector(
				`.projects-content > div[data-project-id="${projectId}"]`,
			);

			if (targetButton && targetContent) {
				// Активация кнопки
				targetButton.classList.add('active');

				// Показ контента
				targetContent.classList.remove('hidden');
				activeProjectId = projectId;

				// Если нужно привязаться к элементу (snap)
				if (snapToElement && projectsList) {
					snapToListItem(targetButton.closest('.projects-list_item'));
				}

				// На мобильных - модальное окно
				if (window.innerWidth < 1024 && !isInitial && !isFromScroll) {
					showMobileModal(targetContent);
				}
			}
		}

		function showMobileModal(contentElement) {
			closeCurrentModal();

			const modal = document.createElement('div');
			modal.className =
				'fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4';
			modal.id = 'project-modal';

			const modalContainer = document.createElement('div');
			modalContainer.className =
				'bg-white p-3 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative projects-content block!';

			const modalContent = contentElement.cloneNode(true);
			modalContent.classList.remove('hidden');

			const existingCloseButtons = modalContent.querySelectorAll('button');
			existingCloseButtons.forEach((btn) => btn.remove());

			const closeButton = document.createElement('button');
			closeButton.className =
				'absolute right-4 top-4 size-10 flex justify-center items-center rounded-full z-10 hover:bg-cyan-700 transition-colors';
			closeButton.innerHTML = '<i class="bi bi-x text-white text-3xl"></i>';
			closeButton.setAttribute('aria-label', 'Закрыть');

			closeButton.addEventListener('click', () => {
				closeCurrentModal();
			});

			const firstChild = modalContent.firstElementChild;
			if (firstChild) {
				firstChild.prepend(closeButton);
			} else {
				modalContent.prepend(closeButton);
			}

			modalContainer.appendChild(modalContent);
			modal.appendChild(modalContainer);
			document.body.appendChild(modal);
			currentModal = modal;

			document.body.style.overflow = 'hidden';

			modal.addEventListener('click', (e) => {
				if (e.target === modal) {
					closeCurrentModal();
				}
			});

			const escHandler = (e) => {
				if (e.key === 'Escape') {
					closeCurrentModal();
					document.removeEventListener('keydown', escHandler);
				}
			};
			document.addEventListener('keydown', escHandler);
		}

		// Функция для привязки скролла к элементу (snap)
		function snapToListItem(listItem) {
			if (!projectsList || !listItem) return;

			isScrolling = true;

			// Вычисляем позицию для скролла
			const listRect = projectsList.getBoundingClientRect();
			const itemRect = listItem.getBoundingClientRect();
			const listScrollTop = projectsList.scrollTop;
			const targetScrollTop = listScrollTop + (itemRect.top - listRect.top);

			// Плавный скролл к элементу
			projectsList.scrollTo({
				top: targetScrollTop,
				behavior: 'smooth',
			});

			// Сбрасываем флаг после завершения скролла
			setTimeout(() => {
				isScrolling = false;
			}, 300);
		}

		// Функция для определения ближайшего элемента для привязки
		function getNearestSnapElement() {
			const listItems = wrapper.querySelectorAll('.projects-list_item');
			const viewportHeight = window.innerHeight;
			const viewportCenter = viewportHeight / 2;

			let closestItem = null;
			let minDistance = Infinity;

			listItems.forEach((item) => {
				const itemRect = item.getBoundingClientRect();
				const itemCenter = itemRect.top + itemRect.height / 2;
				const distance = Math.abs(itemCenter - viewportCenter);

				// Проверяем, находится ли элемент в видимой области
				const isVisible = itemRect.top < viewportHeight && itemRect.bottom > 0;

				if (isVisible && distance < minDistance) {
					minDistance = distance;
					closestItem = item;
				}
			});

			return closestItem;
		}

		// Обработчик скролла страницы с привязкой (snap)
		// function handlePageScroll() {
		// 	if (isScrolling) return; // Пропускаем, если уже идет программный скролл

		// 	if (scrollTimeout) clearTimeout(scrollTimeout);

		// 	scrollTimeout = setTimeout(() => {
		// 		const nearestItem = getNearestSnapElement();

		// 		if (nearestItem) {
		// 			const button = nearestItem.querySelector('button');
		// 			if (button && button.dataset.projectId !== activeProjectId) {
		// 				switchProject(button.dataset.projectId, false, true, true);
		// 			}
		// 		}
		// 	}, 50);
		// }

		// Обработчик для инерционного скролла на мобильных
		function handleTouchEvents() {
			if (!projectsList) return;

			let touchStartY = 0;
			let touchStartTime = 0;
			let velocity = 0;

			projectsList.addEventListener(
				'touchstart',
				(e) => {
					touchStartY = e.touches[0].clientY;
					touchStartTime = Date.now();
					velocity = 0;
				},
				{ passive: true },
			);

			projectsList.addEventListener(
				'touchmove',
				(e) => {
					const touchY = e.touches[0].clientY;
					const deltaY = touchY - touchStartY;
					const currentTime = Date.now();
					const deltaTime = currentTime - touchStartTime;

					if (deltaTime > 0) {
						velocity = deltaY / deltaTime;
					}
				},
				{ passive: true },
			);

			projectsList.addEventListener(
				'touchend',
				(e) => {
					// Если была достаточная скорость, выполняем привязку
					if (Math.abs(velocity) > 0.3) {
						setTimeout(() => {
							const nearestItem = getNearestSnapElement();
							if (nearestItem) {
								const button = nearestItem.querySelector('button');
								if (button) {
									switchProject(button.dataset.projectId, false, true, true);
								}
							}
						}, 100);
					}
				},
				{ passive: true },
			);
		}

		// Обработчики событий
		projectButtons.forEach((button) => {
			button.addEventListener('click', function (e) {
				e.preventDefault();
				switchProject(this.dataset.projectId, false, false, true);
			});
		});

		// Обработчик скролла страницы
		// window.addEventListener('scroll', handlePageScroll);

		// Инициализация обработчиков для мобильных
		handleTouchEvents();

		// Управление видимостью контента
		function updateContentVisibility() {
			if (window.innerWidth >= 1024) {
				projectsContent.classList.remove('hidden');
				projectsContent.classList.add('lg:flex');
				closeCurrentModal();
			} else {
				projectsContent.classList.add('hidden');
				projectsContent.classList.remove('lg:flex');
			}
		}

		// Инициализация
		updateContentVisibility();
		window.addEventListener('resize', updateContentVisibility);

		// Активация первого проекта или активного
		const activeButton =
			wrapper.querySelector('button.active') || projectButtons[0];
		if (activeButton) {
			activeProjectId = activeButton.dataset.projectId;
			switchProject(activeProjectId, true);
		}
	});

	window.addEventListener('resize', function () {
		if (window.innerWidth >= 1024) {
			closeCurrentModal();
		}
	});

	const partnersSections = document.querySelectorAll('.partners');

	partnersSections.forEach((section) => {
		const partnersList = section.querySelector('.partners_list');
		const partnerItems = partnersList.querySelectorAll('li');

		if (!partnersList || partnerItems.length === 0) return;

		// Конфигурация
		const config = {
			speed: 50, // пикселей в секунду
			gap: 16, // gap-4 = 16px
			pauseOnHover: true,
			direction: 'left', // Движение слева направо
		};

		// Создаем клоны для бесконечной анимации
		function setupAnimation() {
			// Очищаем старые клоны
			const oldClones = partnersList.querySelectorAll('.partners_item-clone');
			oldClones.forEach((clone) => clone.remove());

			// Рассчитываем, сколько клонов нужно добавить
			const containerWidth = document.body.offsetWidth + 1500;
			const itemWidth = partnerItems[0].offsetWidth + config.gap;
			const visibleItems = Math.ceil(containerWidth / itemWidth);

			// Добавляем клоны в конец (для плавного перехода)
			for (let i = 0; i < visibleItems + 1; i++) {
				partnerItems.forEach((originalItem) => {
					const clone = originalItem.cloneNode(true);
					clone.classList.add('partners_item-clone');
					partnersList.appendChild(clone);
				});
			}

			// Начинаем с позиции, где оригинальные элементы полностью слева
			partnersList.style.transform = `translateX(${-itemWidth * partnerItems.length}px)`;

			return true;
		}

		// Анимация - движение слева направо
		let animationId = null;
		let position = 0;
		let isPaused = false;
		let lastTime = 0;

		function animate(time) {
			if (!lastTime) lastTime = time;
			const deltaTime = (time - lastTime) / 1000; // в секундах
			lastTime = time;

			if (!isPaused) {
				// Двигаем элементы вправо (положительное значение)
				position += config.speed * deltaTime;

				// Рассчитываем ширину всех оригинальных элементов
				const originalItems = partnersList.querySelectorAll(
					'li:not(.partners_item-clone)',
				);
				let totalWidth = 0;
				originalItems.forEach((item) => {
					totalWidth += item.offsetWidth + config.gap;
				});

				// Когда элементы ушли полностью влево, сбрасываем позицию
				if (position >= totalWidth) {
					position = 0;
				}

				// Применяем трансформацию - двигаем влево (отрицательное значение)
				// чтобы создать эффект движения слева направо
				partnersList.style.transform = `translateX(${position - totalWidth}px)`;
				partnersList.style.transition = 'transform 0.1s linear';
			}

			animationId = requestAnimationFrame(animate);
		}

		// Инициализация
		setupAnimation();
		animationId = requestAnimationFrame(animate);

		// Пауза при наведении
		if (config.pauseOnHover) {
			partnersList.addEventListener('mouseenter', () => {
				isPaused = true;
			});

			partnersList.addEventListener('mouseleave', () => {
				isPaused = false;
				lastTime = performance.now();
			});
		}

		// Пауза при фокусе
		const allLinks = partnersList.querySelectorAll('a');
		allLinks.forEach((link) => {
			link.addEventListener('focus', () => {
				isPaused = true;
			});

			link.addEventListener('blur', () => {
				isPaused = false;
				lastTime = performance.now();
			});
		});

		// Ресайз
		let resizeTimeout;
		window.addEventListener('resize', () => {
			clearTimeout(resizeTimeout);
			resizeTimeout = setTimeout(() => {
				setupAnimation();
				position = 0; // Сбрасываем позицию
			}, 250);
		});

		// Сохраняем ссылку для очистки
		section.dataset.animationId = animationId;
	});
});

function processList(list, maxItems) {
	// Удаляем старую карточку "Показать всё/Скрыть"
	list.querySelectorAll('.cards-item').forEach((card) => {
		const title = card.querySelector('.cards-item_title');
		if (
			title &&
			(title.textContent === 'Показать всё' || title.textContent === 'Скрыть')
		) {
			card.remove();
		}
	});

	// Получаем все обычные карточки (не кнопки "Показать всё/Скрыть")
	const allCards = Array.from(list.querySelectorAll('.cards-item')).filter(
		(card) => {
			const title = card.querySelector('.cards-item_title');
			return (
				!title ||
				(title.textContent !== 'Показать всё' && title.textContent !== 'Скрыть')
			);
		},
	);

	if (allCards.length > maxItems) {
		// Скрываем лишние
		allCards.forEach((card, index) => {
			card.style.display = index < maxItems ? 'block' : 'none';
		});

		// Добавляем новую карточку
		const showAllCard = document.createElement('li');
		showAllCard.className = 'cards-item';
		showAllCard.style.display = 'block';
		showAllCard.innerHTML = `
            <a href="#" class="cards-item_link flex items-end">
                <h5 class="cards-item_title text-lg! sm:text-2xl! font-medium m-0!">Показать всё</h5>
            </a>
        `;

		showAllCard.querySelector('a').addEventListener('click', function (e) {
			e.preventDefault();
			const h5 = this.querySelector('h5');

			if (h5.textContent === 'Показать всё') {
				allCards.forEach((card) => (card.style.display = 'block'));
				h5.textContent = 'Скрыть';
			} else {
				allCards.forEach((card, index) => {
					card.style.display = index < maxItems ? 'block' : 'none';
				});
				h5.textContent = 'Показать всё';
			}
		});

		list.appendChild(showAllCard);
	} else {
		// Показываем все, если карточек maxItems или меньше
		allCards.forEach((card) => (card.style.display = 'block'));
	}
}

document.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('.intro-nav');
  const activeItem = document.querySelector('.intro-nav__item .active')?.closest('.intro-nav__item');
  
  if (nav && activeItem) {
    setTimeout(() => {
      const itemLeft = activeItem.offsetLeft;
      const itemWidth = activeItem.offsetWidth;
      const navWidth = nav.clientWidth;
      
      // Центрируем элемент
      nav.scrollTo({
        left: itemLeft - (navWidth - itemWidth) / 2,
        behavior: 'smooth'
      });
    }, 100);
  }
});