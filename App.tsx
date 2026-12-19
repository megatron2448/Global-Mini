import React, { useEffect, useMemo, useRef, useState } from "react";
import heroUrl from "container:///mnt/data/src/assets/b8599ce4e3f1cc31-image_97ded02e6350.webp";
import { mountPlaceListMap, mapsDirectionsUrl } from "@meta-ai/artifact-maps/helpers";
import "@meta-ai/artifact-maps/index.css";
import { Search, Plus, Minus, Trash2, Star, Clock, MapPin, ShoppingBag, UtensilsCrossed, ReceiptText, ChevronRight, X, Check, Coffee, Salad, IceCreamCone, Sandwich, Flame, Leaf, Sparkles, CreditCard, Banknote, QrCode, Phone, User, MessageSquare, PackageCheck, ChefHat, BellRing, HandPlatter, LayoutDashboard, ListOrdered, Store, PencilLine, Bell, MessageCircle, Send, CheckCheck, Cat, Heart, PawPrint, Palette, Award, Eye, Maximize2, BadgeCheck, Trophy, Map as MapIcon, Navigation, Footprints, Globe, ChevronDown, Truck, Users } from "lucide-react";

type Dish = { id: string; name: string; desc: string; price: number; rating: number; category: string; tags: string[]; ingredients: string[]; allergens: string; portion: string; time: string; tint: string; accent: string; icon: "burger" | "taco" | "drink" | "dessert" | "vegan"; popular?: boolean; available?: boolean; custom?: boolean };
type CartRecord = { id: string; value: { dishId: string; qty: number; notes?: string } };
type OrderValue = { number: string; code: string; status: number; items: { dishId: string; name: string; qty: number; price: number; notes?: string }[]; total: number; subtotal: number; discount: number; name: string; phone: string; pickup: string; payment: string; comment: string; createdLabel: string; promoCode?: string };
type FavoriteRecord = { id: string; value: { targetId: string; kind: "dish" | "truck" } };
type InvitationRecord = { id: string; value: { count: number } };
type Promo = { code: string; discount: number; minOrder: number; active: boolean; custom?: boolean };
type PromoRecord = { id: string; value: Promo & { deleted?: boolean } };
type OrderRecord = { id: string; value: OrderValue };
type MenuRecord = { id: string; value: { dishId: string; name?: string; desc?: string; price?: number; category?: string; available?: boolean; deleted?: boolean; custom?: boolean; icon?: Dish["icon"]; tags?: string[]; ingredients?: string[]; allergens?: string; portion?: string; time?: string; tint?: string; accent?: string; rating?: number; popular?: boolean } };
type SettingsRecord = { id: string; value: { open: boolean } };
type NotificationRecord = { id: string; value: { audience: "guest" | "owner"; kind: string; text: string; orderId?: string; orderNumber?: string; read: boolean; createdLabel: string } };
type ChatRecord = { id: string; value: { orderId: string; orderNumber: string; sender: "guest" | "owner"; text: string; createdLabel: string } };
type ReviewRecord = { id: string; value: { orderId: string; orderNumber: string; name: string; rating: number; text: string; createdLabel: string; reply?: string } };
type DemoReview = { id: string; name: string; rating: number; text: string; createdLabel: string; reply?: string; demo: true };
const DEMO_REVIEWS: DemoReview[] = [
  { id: "demo-1", name: "Анна", rating: 5, text: "Чеширский бургер — лучший в городе! Котлета сочная, соус очень вкусный. Заказываю уже третий раз.", createdLabel: "12 мая, 14:20", reply: "Спасибо, Анна! Рады, что вам вкусно. Ждём снова!", demo: true },
  { id: "demo-2", name: "Дмитрий", rating: 5, text: "Быстро приготовили, такос с креветками свежие и с авокадо. Удобно забирать по коду.", createdLabel: "10 мая, 18:05", demo: true },
  { id: "demo-3", name: "Мария", rating: 4, text: "Пончики тёплые и с малиновой глазурью. Хотелось бы чуть больше порцию, а так всё отлично.", createdLabel: "8 мая, 11:40", reply: "Мария, спасибо за отзыв! Подумаем над порцией.", demo: true },
];
const QUICK_REPLIES = ["Где мой заказ?", "Добавьте соус, пожалуйста", "Спасибо!", "Заказ готов, подходите"];
const DEFAULT_PROMOS: Promo[] = [
  { code: "CHESHIRE10", discount: 10, minOrder: 0, active: true },
  { code: "FRIEND15", discount: 15, minOrder: 1000, active: true },
];
const INVITE_CODE = "CHESHIRE-FRIEND";
type TruckDesign = { body: string; awning: string; logo: "cat" | "heart" | "paw" | "star"; name: string; slogan: string };
const DEFAULT_TRUCK: TruckDesign = { body: "#E63946", awning: "#7B4B94", logo: "cat", name: "Cheshire Kitchen", slogan: "Горячие блюда с колёс — быстро, вкусно, рядом." };
type ThemeMode = "light" | "dark";
type ThemeSettings = { mode: ThemeMode; accent: string; minimalist?: boolean };
const DEFAULT_THEME: ThemeSettings = { mode: "light", accent: "#E63946", minimalist: false };
const ACCENTS = [
  { id: "#E63946", label: "Коралл" }, { id: "#9B5CFF", label: "Фиолет" },
  { id: "#2EC4A6", label: "Мята" }, { id: "#FFB020", label: "Солнце" },
];
// Stage 7 — Language switcher RU / EN / ES.
// Interface strings are authored in Russian; t[lang][key] below maps each
// Russian interface phrase to EN/ES. User-entered dish names/descriptions,
// names, comments and review texts are not in the dictionary, so they stay
// exactly as entered. Prices keep the ₽ format and dates keep their format.
type Lang = "ru" | "en" | "es";
const LANG_OPTIONS: { id: Lang; flag: string; name: string; code: string }[] = [
  { id: "ru", flag: "🇷🇺", name: "Русский", code: "RU" },
  { id: "en", flag: "🇬🇧", name: "English", code: "EN" },
  { id: "es", flag: "🇪🇸", name: "Español", code: "ES" },
];
const t: Record<Exclude<Lang, "ru">, Record<string, string>> = { en: {}, es: {} };
const I18N: Record<string, [string, string]> = {
  "Главная": ["Home", "Inicio"], "Меню": ["Menu", "Menú"], "Карта": ["Map", "Mapa"], "Корзина": ["Cart", "Carrito"],
  "Моё": ["My", "Lo mío"], "Сейчас": ["Now", "Ahora"], "Мой трак": ["My Truck", "Mi camión"], "Люди": ["People", "Gente"], "Оформление": ["Appearance", "Apariencia"],
  "Меню блюд": ["Dish menu", "Menú de platos"], "Студия дизайна": ["Design studio", "Estudio de diseño"], "Локация на карте": ["Location on map", "Ubicación en el mapa"], "Статистика": ["Statistics", "Estadísticas"], "Меню для печати / экрана": ["Menu for print / screen", "Menú para imprimir / pantalla"],
  "Значки и приглашения": ["Badges and invitations", "Insignias e invitaciones"], "Формат": ["Format", "Formato"], "Печать": ["Print", "Imprimir"],
  "Минимализм": ["Minimalist", "Minimalismo"], "Только главное": ["Only the essentials", "Solo lo esencial"], "Чистый интерфейс: только главное": ["Clean interface: only the essentials", "Interfaz limpia: solo lo esencial"],
  "Профиль": ["Profile", "Perfil"], "Приглашения": ["Invitations", "Invitaciones"], "Настройки": ["Settings", "Ajustes"],
  "Ещё": ["More", "Más"], "Ещё настройки": ["More settings", "Más ajustes"], "Свернуть": ["Collapse", "Contraer"],
  "Локация": ["Location", "Ubicación"], "Тема и язык": ["Theme and language", "Tema e idioma"],
  "Минимализм включён": ["Minimalist on", "Minimalismo activado"], "Минимализм выключен": ["Minimalist off", "Minimalismo desactivado"],
  "Заказы": ["Orders", "Pedidos"], "Значки": ["Badges", "Insignias"], "Чат": ["Chat", "Chat"], "Дашборд": ["Dashboard", "Panel"],
  "Студия": ["Studio", "Estudio"], "Карта траков": ["Truck map", "Mapa de camiones"], "Гость": ["Guest", "Invitado"],
  "Владелец": ["Owner", "Propietario"], "Открыто": ["Open", "Abierto"], "Закрыто": ["Closed", "Cerrado"],
  "Сейчас закрыто": ["Closed now", "Cerrado ahora"], "Баллы:": ["Points:", "Puntos:"], "Ранг": ["Rank", "Rango"],
  "значков": ["badges", "insignias"], "Язык": ["Language", "Idioma"], "Выбор роли": ["Choose role", "Elegir rol"],
  "Открыть уведомления": ["Open notifications", "Abrir notificaciones"], "Настройки темы": ["Theme settings", "Ajustes de tema"],
  "Открыть корзину": ["Open cart", "Abrir carrito"], "Закрыть трак": ["Close truck", "Cerrar camión"], "Открыть трак": ["Open truck", "Abrir camión"],
  "Сохранённые данные пока недоступны. Корзина и заказы появятся после восстановления связи.": ["Saved data is unavailable right now. Your cart and orders will appear once the connection is back.", "Los datos guardados no están disponibles ahora. Tu carrito y pedidos aparecerán cuando vuelva la conexión."],
  "Не удалось сохранить язык. Попробуйте ещё раз.": ["Could not save the language. Please try again.", "No se pudo guardar el idioma. Inténtalo de nuevo."],
  "Сегодня заказов": ["Orders today", "Pedidos de hoy"], "Выручка сегодня": ["Revenue today", "Ingresos de hoy"],
  "Средний чек": ["Average check", "Ticket medio"], "В очереди": ["In queue", "En cola"], "Тема": ["Theme", "Tema"],
  "Светлая или тёмная • акцент и язык": ["Light or dark • accent and language", "Claro u oscuro • acento e idioma"],
  "Трак сейчас:": ["Truck now:", "Camión ahora:"], "открыт": ["open", "abierto"], "закрыт": ["closed", "cerrado"],
  "Гости видят меню и могут заказывать.": ["Guests can see the menu and place orders.", "Los invitados ven el menú y pueden pedir."],
  "Гости видят баннер «Сейчас закрыто», добавление в корзину недоступно.": ["Guests see a “Closed now” banner and cannot add items to the cart.", "Los invitados ven un aviso «Cerrado ahora» y no pueden añadir al carrito."],
  "Закрыть": ["Close", "Cerrar"], "Открыть": ["Open", "Abrir"], "Моё местоположение": ["My location", "Mi ubicación"],
  "Обновлено:": ["Updated:", "Actualizado:"], "Показывать на карте": ["Show on map", "Mostrar en el mapa"],
  "Гости видят Cheshire Kitchen на карте и в списке траков.": ["Guests see Cheshire Kitchen on the map and in the truck list.", "Los invitados ven Cheshire Kitchen en el mapa y en la lista de camiones."],
  "Cheshire Kitchen скрыт: гости не видят его на карте и в списке траков.": ["Cheshire Kitchen is hidden: guests do not see it on the map or in the truck list.", "Cheshire Kitchen está oculto: los invitados no lo ven en el mapa ni en la lista."],
  "Обновить локацию": ["Update location", "Actualizar ubicación"], "Сохраняем…": ["Saving…", "Guardando…"],
  "Промо": ["Promo", "Promo"], "Создать промо": ["Create promo", "Crear promo"], "Код": ["Code", "Código"],
  "Например: SUMMER20": ["E.g. SUMMER20", "Ej.: SUMMER20"], "Скидка, %": ["Discount, %", "Descuento, %"],
  "Мин. заказ, ₽": ["Min. order, ₽", "Pedido mín., ₽"], "Активный": ["Active", "Activo"], "Отмена": ["Cancel", "Cancelar"],
  "Промокодов пока нет": ["No promo codes yet", "Aún no hay códigos promocionales"],
  "без минимальной суммы •": ["no minimum •", "sin mínimo •"], "Использований:": ["Uses:", "Usos:"],
  "Активен": ["Active", "Activo"], "Выключен": ["Off", "Desactivado"], "Неактивный": ["Inactive", "Inactivo"],
  "Деактивировать": ["Deactivate", "Desactivar"], "Удалить": ["Delete", "Eliminar"],
  "Топ гостей по значкам": ["Top guests by badges", "Mejores invitados por insignias"], "по заказам": ["by orders", "por pedidos"],
  "Пока нет заказов — топ появится после первого заказа.": ["No orders yet — the top list will appear after the first order.", "Aún no hay pedidos: la lista aparecerá tras el primer pedido."],
  "заказов •": ["orders •", "pedidos •"], "выдано": ["picked up", "entregados"],
  "Последние заказы": ["Recent orders", "Pedidos recientes"], "Вся очередь →": ["Full queue →", "Toda la cola →"],
  "Нет заказов в очереди": ["No orders in the queue", "No hay pedidos en cola"], "• Код": ["• Code", "• Código"],
  "Принят": ["Accepted", "Aceptado"], "Готовится": ["Preparing", "Preparando"], "Готов": ["Ready", "Listo"], "Выдан": ["Picked up", "Entregado"],
  "Итого": ["Total", "Total"], "Отзывы": ["Reviews", "Reseñas"], "отзывов": ["reviews", "reseñas"],
  "Ответ трака:": ["Truck reply:", "Respuesta del camión:"], "Ответить на отзыв…": ["Reply to the review…", "Responder a la reseña…"],
  "Ответить": ["Reply", "Responder"], "Изменить ответ…": ["Edit reply…", "Editar respuesta…"], "Обновить ответ": ["Update reply", "Actualizar respuesta"],
  "Добавить блюдо": ["Add dish", "Añadir plato"],
  "Предпросмотр обновляется сразу при изменении настроек": ["The preview updates as soon as you change the settings", "La vista previa se actualiza al cambiar los ajustes"],
  "Цвет кузова": ["Body color", "Color de la carrocería"], "Цвет навеса": ["Awning color", "Color del toldo"],
  "Кораллово-красный": ["Coral red", "Rojo coral"], "Фиолетовый": ["Purple", "Morado"], "Мятный": ["Mint", "Menta"],
  "Солнечно-жёлтый": ["Sunny yellow", "Amarillo sol"], "Небесно-голубой": ["Sky blue", "Azul cielo"], "Графит": ["Graphite", "Grafito"],
  "Кремовый": ["Cream", "Crema"], "Стиль логотипа": ["Logo style", "Estilo del logo"], "Кот": ["Cat", "Gato"],
  "Сердце": ["Heart", "Corazón"], "Лапа": ["Paw", "Pata"], "Звезда": ["Star", "Estrella"],
  "Название трака": ["Truck name", "Nombre del camión"], "Слоган": ["Slogan", "Eslogan"],
  "Короткий слоган трака": ["Short truck slogan", "Eslogan corto del camión"],
  "Сохранить дизайн": ["Save design", "Guardar diseño"],
  "Сохранённый дизайн появится на карточке трака у гостей.": ["The saved design will appear on the truck card for guests.", "El diseño guardado aparecerá en la tarjeta del camión para los invitados."],
  "Галерея скинов": ["Skin gallery", "Galería de diseños"], "Классика": ["Classic", "Clásico"],
  "Коралловый кузов и фиолетовый навес": ["Coral body and purple awning", "Carrocería coral y toldo morado"],
  "Фиолетовый вечер": ["Violet evening", "Tarde violeta"], "Фиолетовый кузов и коралловый навес": ["Purple body and coral awning", "Carrocería morada y toldo coral"],
  "Летний сад": ["Summer garden", "Jardín de verano"], "Мятный кузов и солнечный навес": ["Mint body and sunny awning", "Carrocería menta y toldo soleado"],
  "Применить": ["Apply", "Aplicar"],
  "Предпросмотр всегда показывает актуальные цены, наличие и новые блюда.": ["The preview always shows current prices, availability and new dishes.", "La vista previa siempre muestra precios, disponibilidad y platos nuevos."],
  "Все": ["All", "Todos"], "Новые": ["New", "Nuevos"], "Готовятся": ["Preparing", "En preparación"], "Готовы": ["Ready", "Listos"], "Выданы": ["Picked up", "Entregados"],
  "Код получения": ["Pickup code", "Código de recogida"], "Телефон:": ["Phone:", "Teléfono:"], "• Оплата:": ["• Payment:", "• Pago:"],
  "Оплата:": ["Payment:", "Pago:"], "Заказ выдан": ["Order picked up", "Pedido entregado"], "сообщ.": ["msgs", "mensajes"],
  "Чаты по заказам. Выберите заказ, чтобы написать или прочитать сообщения.": ["Chats by order. Choose an order to write or read messages.", "Chats por pedido. Elige un pedido para escribir o leer mensajes."],
  "Пока нет заказов — чаты появятся после первого заказа.": ["No orders yet — chats will appear after the first order.", "Aún no hay pedidos: los chats aparecerán tras el primer pedido."],
  "Нет сообщений — напишите первым": ["No messages — write the first one", "Sin mensajes: escribe el primero"], "Новый чат": ["New chat", "Chat nuevo"],
  "Где мой заказ?": ["Where is my order?", "¿Dónde está mi pedido?"], "Добавьте соус, пожалуйста": ["Add sauce, please", "Añade salsa, por favor"],
  "Спасибо!": ["Thanks!", "¡Gracias!"], "Заказ готов, подходите": ["Your order is ready, come on over", "Tu pedido está listo, acércate"],
  "Поняли, готовим! Напишем, как будет готово.": ["Got it, we are cooking! We will message you when it is ready.", "¡Entendido, estamos cocinando! Te escribiremos cuando esté listo."],
  "Трак: Поняли, готовим! Напишем, как будет готово.": ["Truck: Got it, we are cooking! We will message you when it is ready.", "Camión: ¡Entendido, estamos cocinando! Te escribiremos cuando esté listo."],
  "Новое блюдо": ["New dish", "Plato nuevo"], "Название": ["Name", "Nombre"],
  "Например: Бургер с халапеньо": ["E.g. Jalapeño burger", "Ej.: Hamburguesa con jalapeño"],
  "Категория": ["Category", "Categoría"], "Цена, ₽": ["Price, ₽", "Precio, ₽"], "Описание": ["Description", "Descripción"],
  "Короткое описание блюда": ["Short dish description", "Descripción corta del plato"], "Сохранить блюдо": ["Save dish", "Guardar plato"],
  "Бургеры": ["Burgers", "Hamburguesas"], "Такос": ["Tacos", "Tacos"], "Напитки": ["Drinks", "Bebidas"],
  "Десерты": ["Desserts", "Postres"], "Веган": ["Vegan", "Vegano"], "Избранное": ["Favorites", "Favoritos"],
  "Нет в наличии": ["Out of stock", "No disponible"], "В наличии": ["In stock", "Disponible"], "нет в наличии": ["out of stock", "no disponible"],
  "Трак временно не принимает заказы. Загляните чуть позже.": ["The truck is not taking orders right now. Please check back soon.", "El camión no acepta pedidos ahora. Vuelve un poco más tarde."],
  "Фудтрак Cheshire Kitchen": ["Cheshire Kitchen food truck", "Camión de comida Cheshire Kitchen"],
  "Привет! Что вкусного сегодня?": ["Hi! What tasty thing today?", "¡Hola! ¿Qué apetece hoy?"],
  "Горячие блюда с колёс — быстро, вкусно, рядом.": ["Hot dishes on wheels — fast, tasty, nearby.", "Platos calientes sobre ruedas: rápido, rico y cerca."],
  "Найти бургер, такос, напиток…": ["Find a burger, tacos, a drink…", "Busca hamburguesa, tacos, bebida…"],
  "мин": ["min", "min"], "Улица вкусов, 12 • Самовывоз": ["Taste Street, 12 • Pickup", "Calle del Sabor, 12 • Para recoger"],
  "Самовывоз": ["Pickup", "Para recoger"], "Подробнее": ["Details", "Detalles"], "Добавить": ["Add", "Añadir"],
  "Все избранные →": ["All favorites →", "Todos los favoritos →"], "Популярное": ["Popular", "Populares"], "Всё меню →": ["Full menu →", "Todo el menú →"],
  "Скидка": ["Discount", "Descuento"], "на первый заказ": ["on your first order", "en tu primer pedido"],
  "Введите промокод в корзине и получите скидку.": ["Enter the promo code in your cart to get the discount.", "Introduce el código en el carrito para obtener el descuento."],
  "Промокоды": ["Promo codes", "Códigos promocionales"], "Сейчас нет активных промокодов.": ["There are no active promo codes right now.", "Ahora no hay códigos promocionales activos."],
  "Пригласить друзей": ["Invite friends", "Invitar amigos"],
  "Приходи в Foodtrac, скидка 10% по коду CHESHIRE-FRIEND": ["Come to Foodtrac, 10% off with code CHESHIRE-FRIEND", "Ven a Foodtrac, 10% de descuento con el código CHESHIRE-FRIEND"],
  "Код приглашения": ["Invitation code", "Código de invitación"], "Копировать": ["Copy", "Copiar"],

  "Отзывы гостей": ["Guest reviews", "Reseñas de invitados"], "Смотреть меню": ["View menu", "Ver menú"],
  "Фудтраки рядом в Лос-Анджелесе. Нажмите на трак, чтобы посмотреть детали.": ["Food trucks nearby in Los Angeles. Tap a truck to see details.", "Camiones de comida cerca en Los Ángeles. Toca un camión para ver detalles."],
  "Найти трак или кухню…": ["Find a truck or cuisine…", "Busca un camión o cocina…"],
  "Открытые": ["Open", "Abiertos"], "Рядом (<2 км)": ["Nearby (<2 km)", "Cerca (<2 km)"],
  "Карта недоступна": ["Map unavailable", "Mapa no disponible"],
  "Траки не найдены. Попробуйте другой запрос или фильтр.": ["No trucks found. Try another search or filter.", "No se encontraron camiones. Prueba otra búsqueda o filtro."],
  "Скоро закрытие": ["Closing soon", "Cierra pronto"], "км": ["km", "km"], "мин пешком": ["min walk", "min a pie"],
  "Не на карте": ["Not on map", "No está en el mapa"], "Карта фудтраков в Лос-Анджелесе": ["Map of food trucks in Los Angeles", "Mapa de camiones de comida en Los Ángeles"],
  "Американская • бургеры и такос": ["American • burgers and tacos", "Americana • hamburguesas y tacos"],
  "Мексиканская • такос и буррито": ["Mexican • tacos and burritos", "Mexicana • tacos y burritos"],
  "Бургеры • картошка и шейки": ["Burgers • fries and shakes", "Hamburguesas • patatas y batidos"],
  "Веганская • боулы и салаты": ["Vegan • bowls and salads", "Vegana • bowls y ensaladas"],
  "Наш трак у Grand Central Market: горячие бургеры, такос и лимонады. Забирайте заказ по коду у окошка.": ["Our truck by Grand Central Market: hot burgers, tacos and lemonades. Pick up your order with the code at the window.", "Nuestro camión junto a Grand Central Market: hamburguesas calientes, tacos y limonadas. Recoge tu pedido con el código en la ventanilla."],
  "Яркий трак в Arts District с такос на свежей тортилье, сальсой дня и агуа фреска.": ["A bright truck in the Arts District with tacos on fresh tortillas, salsa of the day and agua fresca.", "Un camión colorido en Arts District con tacos en tortilla fresca, salsa del día y agua fresca."],
  "Фиолетовый трак у Echo Park: смэш-бургеры, сырная картошка и молочные шейки.": ["A purple truck by Echo Park: smash burgers, cheesy fries and milkshakes.", "Un camión morado junto a Echo Park: smash burgers, patatas con queso y batidos."],
  "Мятный веганский трак в Silver Lake: зелёные боулы, салаты с киноа и смузи.": ["A mint vegan truck in Silver Lake: green bowls, quinoa salads and smoothies.", "Un camión vegano menta en Silver Lake: bowls verdes, ensaladas de quinoa y smoothies."],
  "Популярные блюда": ["Popular dishes", "Platos populares"], "Построить маршрут": ["Get directions", "Cómo llegar"],
  "Маршрут недоступен: трак не на карте": ["Directions unavailable: truck is not on the map", "Ruta no disponible: el camión no está en el mapa"],
  "Закрыть карточку трака": ["Close truck card", "Cerrar tarjeta del camión"],
  "баллов": ["points", "puntos"], "Получено значков:": ["Badges earned:", "Insignias obtenidas:"], "из": ["of", "de"], "• Заказов:": ["• Orders:", "• Pedidos:"],
  "Первый заказ": ["First order", "Primer pedido"], "Ваш первый заказ у трака": ["Your first order at the truck", "Tu primer pedido en el camión"],
  "Гурман": ["Gourmet", "Gourmet"], "Оформите 5 заказов": ["Place 5 orders", "Haz 5 pedidos"],
  "Постоянный гость": ["Regular guest", "Cliente habitual"], "Оформите 10 заказов": ["Place 10 orders", "Haz 10 pedidos"],
  "Любитель тако": ["Taco lover", "Amante de los tacos"], "Закажите 5 такос": ["Order 5 tacos", "Pide 5 tacos"],
  "Сладкоежка": ["Sweet tooth", "Goloso"], "Закажите 5 десертов": ["Order 5 desserts", "Pide 5 postres"],
  "Веган-герой": ["Vegan hero", "Héroe vegano"], "Закажите 5 веганских блюд": ["Order 5 vegan dishes", "Pide 5 platos veganos"],
  "Отзыв месяца": ["Review of the month", "Reseña del mes"], "Оставьте отзыв о заказе": ["Leave a review of an order", "Deja una reseña de un pedido"],
  "Друг трака": ["Truck friend", "Amigo del camión"], "Пригласите 5 друзей": ["Invite 5 friends", "Invita a 5 amigos"],
  "Получен": ["Earned", "Obtenida"], "Закрыт": ["Locked", "Bloqueada"],
  "Собрать ещё значки в меню": ["Earn more badges in the menu", "Gana más insignias en el menú"],
  "Значок получен!": ["Badge earned!", "¡Insignia obtenida!"], "Посмотреть значки": ["View badges", "Ver insignias"],
  "Найти блюдо…": ["Find a dish…", "Busca un plato…"],
  "В избранном пока пусто. Нажмите сердечко на блюде.": ["No favorites yet. Tap the heart on a dish.", "Aún no hay favoritos. Toca el corazón en un plato."],
  "Ничего не найдено. Попробуйте другое название.": ["Nothing found. Try another name.", "No se encontró nada. Prueba otro nombre."],
  "острое": ["spicy", "picante"], "веган": ["vegan", "vegano"], "хит": ["hit", "éxito"],
  "В корзине:": ["In cart:", "En el carrito:"], "Убавить": ["Decrease", "Quitar uno"], "Прибавить": ["Increase", "Añadir uno"],
  "Корзина пуста": ["Your cart is empty", "Tu carrito está vacío"],
  "Загляните в меню — там уже ждёт что-то вкусное.": ["Take a look at the menu — something tasty is waiting.", "Mira el menú: algo rico te espera."],
  "Перейти в меню": ["Go to menu", "Ir al menú"], "/ шт": ["/ pc", "/ ud."], "Заметка:": ["Note:", "Nota:"],
  "Удалить блюдо": ["Remove dish", "Eliminar plato"], "Промокод": ["Promo code", "Código promocional"],
  "Подытог": ["Subtotal", "Subtotal"], "Сервисный сбор": ["Service fee", "Cargo por servicio"],
  "Оформление": ["Checkout", "Finalizar pedido"], "Имя": ["Name", "Nombre"], "Как к вам обращаться": ["What should we call you", "Cómo te llamamos"],
  "Телефон": ["Phone", "Teléfono"], "Время получения": ["Pickup time", "Hora de recogida"],
  "Как можно скорее": ["As soon as possible", "Lo antes posible"], "Способ оплаты": ["Payment method", "Método de pago"],
  "Картой": ["Card", "Tarjeta"], "Наличные": ["Cash", "Efectivo"], "Комментарий": ["Comment", "Comentario"],
  "Вечернее меню у трака — заходите за тёплым.": ["Evening menu at the truck — come by for something warm.", "Menú de tarde en el camión: ven por algo caliente."],
  "Летние вкусы, зелень и солнце в каждом блюде.": ["Summer flavors, greens and sunshine in every dish.", "Sabores de verano, verde y sol en cada plato."],
  "Например: без лука, пожалуйста": ["E.g. no onion, please", "Ej.: sin cebolla, por favor"],
  "Оформить заказ •": ["Place order •", "Hacer pedido •"], "Оформляем…": ["Placing…", "Realizando…"],
  "Заказов пока нет": ["No orders yet", "Aún no hay pedidos"],
  "Ваш первый заказ появится здесь сразу после оформления.": ["Your first order will appear here right after checkout.", "Tu primer pedido aparecerá aquí tras finalizarlo."],
  "Выбрать блюдо": ["Choose a dish", "Elegir un plato"], "Примерное время": ["Estimated time", "Tiempo estimado"],
  "Получатель:": ["Recipient:", "Destinatario:"], "Чат по заказу": ["Order chat", "Chat del pedido"],
  "Оставить отзыв": ["Leave a review", "Dejar una reseña"],
  "Отзыв отправлен — спасибо!": ["Review sent — thank you!", "Reseña enviada: ¡gracias!"],
  "Симулировать следующий статус": ["Simulate next status", "Simular siguiente estado"],
  "Заказ выдан. Приятного аппетита!": ["Order picked up. Enjoy your meal!", "Pedido entregado. ¡Buen provecho!"],
  "Уведомления": ["Notifications", "Notificaciones"], "Для владельца": ["For owner", "Para el propietario"],
  "Для гостя": ["For guest", "Para el invitado"], "• Непрочитанных:": ["• Unread:", "• Sin leer:"],
  "Закрыть уведомления": ["Close notifications", "Cerrar notificaciones"],
  "Отметить все прочитанными": ["Mark all as read", "Marcar todo como leído"],
  "Пока нет уведомлений": ["No notifications yet", "Aún no hay notificaciones"],
  "Прочитано": ["Read", "Leída"], "Не прочитано": ["Unread", "Sin leer"],
  "Напишите первое сообщение по этому заказу.": ["Write the first message about this order.", "Escribe el primer mensaje sobre este pedido."],
  "Трак": ["Truck", "Camión"], "Напишите сообщение…": ["Write a message…", "Escribe un mensaje…"],
  "Отправить сообщение": ["Send message", "Enviar mensaje"], "Закрыть чат": ["Close chat", "Cerrar chat"],
  "Заказ": ["Order", "Pedido"], "Ваша оценка": ["Your rating", "Tu valoración"],
  "Расскажите, как вам было": ["Tell us how it was", "Cuéntanos cómo fue"],
  "Что понравилось? Что можно улучшить?": ["What did you like? What could be better?", "¿Qué te gustó? ¿Qué se puede mejorar?"],
  "Отправить отзыв": ["Send review", "Enviar reseña"], "Отправляем…": ["Sending…", "Enviando…"], "Закрыть отзыв": ["Close review", "Cerrar reseña"],
  "Удалить блюдо?": ["Delete dish?", "¿Eliminar plato?"],
  "Состав": ["Ingredients", "Ingredientes"], "Аллергены:": ["Allergens:", "Alérgenos:"],
  "Пожелание к блюду": ["Note for the dish", "Nota para el plato"], "Например: без лука": ["E.g. no onion", "Ej.: sin cebolla"],
  "шт": ["pc", "ud."], "Добавить в корзину •": ["Add to cart •", "Añadir al carrito •"],
  "Промокод CHESHIRE10 — скидка 10% на первый заказ": ["Promo code CHESHIRE10 — 10% off your first order", "Código CHESHIRE10: 10% en tu primer pedido"],
  "Самовывоз • Улица вкусов, 12": ["Pickup • Taste Street, 12", "Para recoger • Calle del Sabor, 12"],
  "Готово": ["Done", "Listo"], "CHESHIRE10 — скидка 10% на первый заказ": ["CHESHIRE10 — 10% off your first order", "CHESHIRE10: 10% en tu primer pedido"],
  "Открыть TV на весь экран": ["Open TV fullscreen", "Abrir TV en pantalla completa"],
  "Настройки / Тема": ["Settings / Theme", "Ajustes / Tema"],
  "Изменения применяются сразу на всех экранах.": ["Changes apply instantly on every screen.", "Los cambios se aplican al instante en todas las pantallas."],
  "Закрыть настройки темы": ["Close theme settings", "Cerrar ajustes de tema"],
  "Светлая": ["Light", "Claro"], "Тёмная": ["Dark", "Oscuro"],
  "Режим темы": ["Theme mode", "Modo de tema"], "Акцент": ["Accent", "Acento"],
  "Коралл": ["Coral", "Coral"], "Фиолет": ["Violet", "Violeta"], "Мята": ["Mint", "Menta"], "Солнце": ["Sun", "Sol"],
  "Сохранить": ["Save", "Guardar"],
  "Прогресс приглашений": ["Invitation progress", "Progreso de invitaciones"],
  "Трак сейчас закрыт": ["The truck is closed now", "El camión está cerrado ahora"],
  "Блюдо временно недоступно": ["This dish is temporarily unavailable", "Este plato no está disponible temporalmente"],
  "Не удалось сохранить тему. Попробуйте ещё раз.": ["Could not save the theme. Please try again.", "No se pudo guardar el tema. Inténtalo de nuevo."],
  "Не удалось обновить избранное. Попробуйте ещё раз.": ["Could not update favorites. Please try again.", "No se pudieron actualizar los favoritos. Inténtalo de nuevo."],
  "Код скопирован": ["Code copied", "Código copiado"],
  "Промокоды сохранены": ["Promo codes saved", "Códigos promocionales guardados"],
  "Не удалось сохранить промокод. Попробуйте ещё раз.": ["Could not save the promo code. Please try again.", "No se pudo guardar el código. Inténtalo de nuevo."],
  "Укажите код промокода.": ["Enter a promo code.", "Introduce un código promocional."],
  "Укажите скидку от 1 до 90%.": ["Enter a discount from 1 to 90%.", "Introduce un descuento del 1 al 90%."],
  "Такой промокод уже есть.": ["This promo code already exists.", "Este código ya existe."],
  "Трак открыт": ["Truck is open", "Camión abierto"], "Трак закрыт": ["Truck is closed", "Camión cerrado"],
  "Не удалось изменить статус. Попробуйте ещё раз.": ["Could not change the status. Please try again.", "No se pudo cambiar el estado. Inténtalo de nuevo."],
  "Трак показывается на карте гостей": ["The truck is shown on the guests' map", "El camión se muestra en el mapa de invitados"],
  "Трак скрыт с карты гостей": ["The truck is hidden from the guests' map", "El camión está oculto en el mapa de invitados"],
  "Локация обновлена": ["Location updated", "Ubicación actualizada"],
  "Не удалось сохранить локацию. Попробуйте ещё раз.": ["Could not save the location. Please try again.", "No se pudo guardar la ubicación. Inténtalo de nuevo."],
  "Меню сохранено": ["Menu saved", "Menú guardado"],
  "Не удалось сохранить меню. Попробуйте ещё раз.": ["Could not save the menu. Please try again.", "No se pudo guardar el menú. Inténtalo de nuevo."],
  "Укажите цену больше нуля": ["Enter a price above zero", "Introduce un precio mayor que cero"],
  "Укажите название блюда.": ["Enter a dish name.", "Introduce el nombre del plato."],
  "Укажите цену больше нуля.": ["Enter a price above zero.", "Introduce un precio mayor que cero."],
  "Не удалось добавить блюдо. Попробуйте ещё раз.": ["Could not add the dish. Please try again.", "No se pudo añadir el plato. Inténtalo de nuevo."],
  "Блюдо добавлено в меню": ["Dish added to the menu", "Plato añadido al menú"], "Блюдо удалено": ["Dish deleted", "Plato eliminado"],
  "Не удалось удалить блюдо.": ["Could not delete the dish.", "No se pudo eliminar el plato."],
  "Не удалось добавить. Попробуйте ещё раз.": ["Could not add it. Please try again.", "No se pudo añadir. Inténtalo de nuevo."],
  "Не удалось изменить количество": ["Could not change the quantity", "No se pudo cambiar la cantidad"],
  "Не удалось удалить блюдо": ["Could not remove the dish", "No se pudo eliminar el plato"],
  "Дизайн трака сохранён": ["Truck design saved", "Diseño del camión guardado"],
  "Не удалось сохранить дизайн. Попробуйте ещё раз.": ["Could not save the design. Please try again.", "No se pudo guardar el diseño. Inténtalo de nuevo."],
  "Все уведомления прочитаны": ["All notifications read", "Todas las notificaciones leídas"],
  "Не удалось обновить уведомления": ["Could not update notifications", "No se pudieron actualizar las notificaciones"],
  "Не удалось отправить сообщение": ["Could not send the message", "No se pudo enviar el mensaje"],
  "Напишите пару слов о заказе.": ["Write a few words about the order.", "Escribe unas palabras sobre el pedido."],
  "Спасибо за отзыв!": ["Thanks for the review!", "¡Gracias por la reseña!"],
  "Не удалось отправить отзыв. Попробуйте ещё раз.": ["Could not send the review. Please try again.", "No se pudo enviar la reseña. Inténtalo de nuevo."],
  "Ответ на отзыв сохранён": ["Review reply saved", "Respuesta a la reseña guardada"],
  "Не удалось сохранить ответ": ["Could not save the reply", "No se pudo guardar la respuesta"],
  "Промокод не найден. Проверьте код.": ["Promo code not found. Check the code.", "Código no encontrado. Revisa el código."],
  "Этот промокод сейчас неактивен.": ["This promo code is inactive right now.", "Este código está inactivo ahora."],
  "Укажите имя и телефон, чтобы мы могли передать заказ.": ["Enter your name and phone so we can hand over the order.", "Introduce tu nombre y teléfono para entregar el pedido."],
  "Корзина пуста.": ["Your cart is empty.", "Tu carrito está vacío."],
  "Не удалось оформить заказ. Проверьте связь и попробуйте ещё раз.": ["Could not place the order. Check your connection and try again.", "No se pudo hacer el pedido. Revisa la conexión e inténtalo de nuevo."],
  "Статус: Принят": ["Status: Accepted", "Estado: Aceptado"], "Статус: Готовится": ["Status: Preparing", "Estado: Preparando"],
  "Статус: Готов": ["Status: Ready", "Estado: Listo"], "Статус: Выдан": ["Status: Picked up", "Estado: Entregado"],
  "Заказ выдан.": ["Order picked up.", "Pedido entregado."],
  "Корзина пуста. Кот ждёт вкусненького": ["Your cart is empty. The cat is waiting for a treat", "Tu carrito está vacío. El gato espera algo rico"],
  "В избранном пока пусто. Кот ищет любимое блюдо": ["No favorites yet. The cat is looking for a favorite dish", "Aún no hay favoritos. El gato busca su plato favorito"],
  "Ничего не найдено. Кот понюхал — пусто": ["Nothing found. The cat sniffed around — empty", "No se encontró nada. El gato olfateó: vacío"],
  "Заказов пока нет. Кот уже разогрел сковороду": ["No orders yet. The cat has already warmed up the pan", "Aún no hay pedidos. El gato ya calentó la sartén"],
  "Сообщений пока нет. Кот на связи": ["No messages yet. The cat is here", "Aún no hay mensajes. El gato está aquí"],
  "Чатов пока нет. Кот ждёт первый заказ": ["No chats yet. The cat is waiting for the first order", "Aún no hay chats. El gato espera el primer pedido"],
  "Траки не найдены. Кот обошёл весь район": ["No trucks found. The cat checked the whole neighborhood", "No se encontraron camiones. El gato recorrió todo el barrio"],
  "Кот": ["Cat", "Gato"],
};
for (const [key, [en, es]] of Object.entries(I18N)) { t.en[key] = en; t.es[key] = es; }
const I18N_PATTERNS: [RegExp, string, string][] = [
  [/^(\S+) — скидка (\d+)% на первый заказ$/, "$1 — $2% off your first order", "$1: $2% en tu primer pedido"],
  [/^(\S+) — скидка (\d+)% на заказ от (\d+) ₽$/, "$1 — $2% off orders from $3 ₽", "$1: $2% en pedidos desde $3 ₽"],
  [/^Через (\d+) мин$/, "In $1 min", "En $1 min"],
  [/^(\d+)–(\d+) мин$/, "$1–$2 min", "$1–$2 min"],
  [/^(\d+)-(\d+) мин$/, "$1-$2 min", "$1-$2 min"],
  [/^(\d+) мин$/, "$1 min", "$1 min"],
  [/^(\d+) г$/, "$1 g", "$1 g"],
  [/^(\d+) мл$/, "$1 ml", "$1 ml"],
  [/^([\d,]+) км • (\d+) мин пешком$/, "$1 km • $2 min walk", "$1 km • $2 min a pie"],
  [/^([\d,]+) км$/, "$1 km", "$1 km"],
  [/^от (\d+) ₽ •$/, "from $1 ₽ •", "desde $1 ₽ •"],
  [/^на заказ от (\d+) ₽$/, "on orders from $1 ₽", "en pedidos desde $1 ₽"],
  [/^• (\d+) сообщ\.$/, "• $1 msgs", "• $1 mensajes"],
  [/^(\d+) сообщ\.$/, "$1 msgs", "$1 mensajes"],
  [/^В избранном: (.+)$/, "In favorites: $1", "En favoritos: $1"],
  [/^Удалено из избранного: (.+)$/, "Removed from favorites: $1", "Eliminado de favoritos: $1"],
  [/^В избранное: (.+)$/, "Add to favorites: $1", "Añadir a favoritos: $1"],
  [/^Убрать из избранного: (.+)$/, "Remove from favorites: $1", "Quitar de favoritos: $1"],
  [/^(.+) — в корзине$/, "$1 — in your cart", "$1 — en tu carrito"],
  [/^Заказ (#\S+) оформлен$/, "Order $1 placed", "Pedido $1 realizado"],
  [/^Промокод (\S+) удалён$/, "Promo code $1 deleted", "Código $1 eliminado"],
  [/^Промокод (\S+) создан$/, "Promo code $1 created", "Código $1 creado"],
  [/^Промокод (\S+) действует от (\d+) ₽\. Сейчас в корзине (\d+) ₽\.$/, "Promo code $1 works from $2 ₽. Your cart is $3 ₽ now.", "El código $1 funciona desde $2 ₽. Tu carrito es $3 ₽ ahora."],
  [/^Промокод (\S+) действует от (\d+) ₽$/, "Promo code $1 works from $2 ₽", "El código $1 funciona desde $2 ₽"],
  [/^Промокод применён: скидка (\d+)%$/, "Promo code applied: $1% off", "Código aplicado: $1% de descuento"],
  [/^(\d+) \/ (\d+) значков • Приглашено друзей: (\d+) \/ 5$/, "$1 / $2 badges • Friends invited: $3 / 5", "$1 / $2 insignias • Amigos invitados: $3 / 5"],
  [/^Приглашено друзей: (\d+) \/ 5 — до значка Друг трака осталось (\d+)$/, "Friends invited: $1 / 5 — $2 left for the Truck friend badge", "Amigos invitados: $1 / 5 — faltan $2 para la insignia Amigo del camión"],
  [/^Приглашено друзей: (\d+) \/ 5$/, "Friends invited: $1 / 5", "Amigos invitados: $1 / 5"],
  [/^(\d+) \/ (\d+) значков$/, "$1 / $2 badges", "$1 / $2 insignias"],
  [/^Приглашено друзей: 5 \/ 5 — значок Друг трака получен$/, "Friends invited: 5 / 5 — Truck friend badge earned", "Amigos invitados: 5 / 5 — insignia Amigo del camión obtenida"],
  [/^Новый заказ (#\S+) от (.+) на (\d+) ₽$/, "New order $1 from $2 for $3 ₽", "Pedido nuevo $1 de $2 por $3 ₽"],
  [/^Заказ (#\S+): статус изменён на «Принят»$/, "Order $1: status changed to “Accepted”", "Pedido $1: estado cambiado a «Aceptado»"],
  [/^Заказ (#\S+): статус изменён на «Готовится»$/, "Order $1: status changed to “Preparing”", "Pedido $1: estado cambiado a «Preparando»"],
  [/^Заказ (#\S+): статус изменён на «Готов»$/, "Order $1: status changed to “Ready”", "Pedido $1: estado cambiado a «Listo»"],
  [/^Заказ (#\S+): статус изменён на «Выдан»$/, "Order $1: status changed to “Picked up”", "Pedido $1: estado cambiado a «Entregado»"],
  [/^Новый отзыв: (\d+) ★ от (.+) — (.+)$/, "New review: $1 ★ from $2 — $3", "Reseña nueva: $1 ★ de $2 — $3"],
  [/^Гость: (.+)$/, "Guest: $1", "Invitado: $1"],
  [/^Трак: (.+)$/, "Truck: $1", "Camión: $1"],
  [/^Код: (.+)$/, "Code: $1", "Código: $1"],
  [/^Оценка (\d+)$/, "Rating $1", "Valoración $1"],
  [/^Цена: (.+)$/, "Price: $1", "Precio: $1"],
  [/^Наличие: (.+)$/, "Availability: $1", "Disponibilidad: $1"],
  [/^Удалить (.+)$/, "Delete $1", "Eliminar $1"],
  [/^«(.+)» исчезнет из меню гостей\.$/, "“$1” will disappear from the guests' menu.", "«$1» desaparecerá del menú de invitados."],
  [/^Ранг: (\d+) звезды$/, "Rank: $1 stars", "Rango: $1 estrellas"],
  [/^Язык: (RU|EN|ES)$/, "Language: $1", "Idioma: $1"],
  [/^Ежедневно (.+)$/, "Daily $1", "Todos los días $1"],
  [/^Активировать промокод (\S+)$/, "Activate promo code $1", "Activar código $1"],
  [/^Деактивировать промокод (\S+)$/, "Deactivate promo code $1", "Desactivar código $1"],
  [/^Удалить промокод (\S+)$/, "Delete promo code $1", "Eliminar código $1"],
  [/^Избранное \((\d+)\)$/, "Favorites ($1)", "Favoritos ($1)"],
  [/^В корзине: (\d+)$/, "In cart: $1", "En el carrito: $1"],
  [/^Добавить в корзину • (\d+) ₽$/, "Add to cart • $1 ₽", "Añadir al carrito • $1 ₽"],
  [/^Оформить заказ • (\d+) ₽$/, "Place order • $1 ₽", "Hacer pedido • $1 ₽"],
  [/^(\d+) шт$/, "$1 pc", "$1 ud."],
  [/^Заметка: (.+)$/, "Note: $1", "Nota: $1"],
  [/^(\d+) мин пешком$/, "$1 min walk", "$1 min a pie"],
  [/^★ ([\d.]+)$/, "★ $1", "★ $1"],
];
function translateCore(text: string, lang: Lang): string {
  if (lang === "ru" || !text) return text;
  const hit = t[lang][text];
  if (hit) return hit;
  for (const [re, en, es] of I18N_PATTERNS) if (re.test(text)) return text.replace(re, lang === "en" ? en : es);
  for (const sep of [" • ", " · "]) {
    if (text.includes(sep)) return text.split(sep).map(part => translateCore(part, lang)).join(sep);
  }
  return text;
}
function translatePreserving(raw: string, lang: Lang): string {
  const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m || !m[2]) return raw;
  return m[1] + translateCore(m[2], lang) + m[3];
}
// Originals are remembered per node so switching back to RU (or EN<->ES)
// restores/translates from the authored Russian, never from a translation.
const originalTextNodes = new WeakMap<Text, string>();
const originalAttrs = new WeakMap<Element, Record<string, string>>();
function isKnownRendering(original: string, current: string) {
  return current === original || current === translatePreserving(original, "en") || current === translatePreserving(original, "es");
}
function applyTranslations(root: HTMLElement, lang: Lang) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) nodes.push(node as Text);
  for (const textNode of nodes) {
    const parent = textNode.parentElement;
    if (!parent || parent.tagName === "SCRIPT" || parent.tagName === "STYLE" || parent.tagName === "TEXTAREA") continue;
    let original = originalTextNodes.get(textNode);
    if (original === undefined || !isKnownRendering(original, textNode.data)) {
      original = textNode.data;
      originalTextNodes.set(textNode, original);
    }
    const next = lang === "ru" ? original : translatePreserving(original, lang);
    if (textNode.data !== next) textNode.data = next;
  }
  const attrEls = [root, ...Array.from(root.querySelectorAll("[placeholder],[aria-label],[title],[alt]"))];
  for (const el of attrEls) {
    for (const attr of ["placeholder", "aria-label", "title", "alt"]) {
      const current = el.getAttribute(attr);
      if (current == null) continue;
      let store = originalAttrs.get(el);
      if (!store) { store = {}; originalAttrs.set(el, store); }
      let original = store[attr];
      if (original === undefined || !isKnownRendering(original, current)) { original = current; store[attr] = original; }
      const next = lang === "ru" ? original : translatePreserving(original, lang);
      if (current !== next) el.setAttribute(attr, next);
    }
  }
}
function getThemeVars(t: ThemeSettings): React.CSSProperties {
  const base = t.mode === "dark"
    ? { page: "#161413", surface: "#201D1B", input: "#2A2623", line: "#35302B", ink: "#F3EFE9", muted: "#A79E93", soft: "#2A2623", lavender: "#B8AEA2", cream: "#201D1B", deep: "#2A2623" }
    : { page: "#FAF7F1", surface: "#FFFFFF", input: "#F3EEE6", line: "#ECE6DC", ink: "#211D1A", muted: "#8B8378", soft: "#F1ECE3", lavender: "#6E665C", cream: "#FAF7F1", deep: "#F1ECE3" };
  return {
    "--cream": base.cream, "--cream-deep": base.deep, "--coral": t.accent, "--coral-dark": t.accent,
    "--purple": base.lavender, "--purple-soft": base.soft, "--ink": base.ink, "--muted": base.muted,
    "--surface": base.surface, "--surface-2": base.surface, "--input": base.input, "--line": base.line,
    "--mint": base.cream, "--gold": base.muted, "--lavender": base.lavender, "--violet": base.lavender,
    "--violet-deep": base.lavender, "--page": base.page, "--page-2": base.page,
  } as React.CSSProperties;
}
const TRUCK_BODY_COLORS = [
  { id: "#E63946", label: "Кораллово-красный" }, { id: "#7B4B94", label: "Фиолетовый" },
  { id: "#5FAE8A", label: "Мятный" }, { id: "#FFC53D", label: "Солнечно-жёлтый" },
  { id: "#4A90D9", label: "Небесно-голубой" }, { id: "#3A2E2A", label: "Графит" },
];
const TRUCK_AWNING_COLORS = [
  { id: "#7B4B94", label: "Фиолетовый" }, { id: "#E63946", label: "Кораллово-красный" },
  { id: "#FFC53D", label: "Солнечно-жёлтый" }, { id: "#FFF7E8", label: "Кремовый" },
];
const TRUCK_LOGOS = [
  { id: "cat" as const, label: "Кот" }, { id: "heart" as const, label: "Сердце" },
  { id: "paw" as const, label: "Лапа" }, { id: "star" as const, label: "Звезда" },
];
const TRUCK_PRESETS: { id: string; label: string; desc: string; design: TruckDesign }[] = [
  { id: "classic", label: "Классика", desc: "Коралловый кузов и фиолетовый навес", design: { body: "#E63946", awning: "#7B4B94", logo: "cat", name: "Cheshire Kitchen", slogan: "Горячие блюда с колёс — быстро, вкусно, рядом." } },
  { id: "violet-evening", label: "Фиолетовый вечер", desc: "Фиолетовый кузов и коралловый навес", design: { body: "#7B4B94", awning: "#E63946", logo: "star", name: "Cheshire Kitchen", slogan: "Вечернее меню у трака — заходите за тёплым." } },
  { id: "summer-garden", label: "Летний сад", desc: "Мятный кузов и солнечный навес", design: { body: "#5FAE8A", awning: "#FFC53D", logo: "paw", name: "Cheshire Kitchen", slogan: "Летние вкусы, зелень и солнце в каждом блюде." } },
];
function TruckLogo({ logo, size = 34, color = "#fff" }: { logo: TruckDesign["logo"]; size?: number; color?: string }) {
  if (logo === "heart") return <Heart size={size} color={color} fill={color} />;
  if (logo === "paw") return <PawPrint size={size} color={color} />;
  if (logo === "star") return <Star size={size} color={color} fill={color} />;
  return <Cat size={size} color={color} />;
}

type TruckPlace = { id: string; name: string; area: string; cuisine: string; rating: number; status: "Открыто" | "Скоро закрытие" | "Закрыто"; distanceKm: number; walkMin: number; address: string; desc: string; hours: string; popular: string[]; vegan?: boolean; mapLabel?: string; lat?: number; lng?: number };
const TRUCKS: TruckPlace[] = [
  { id: "cheshire", name: "Cheshire Kitchen", area: "Grand Central Market", cuisine: "Американская • бургеры и такос", rating: 4.8, status: "Открыто", distanceKm: 0.4, walkMin: 5, address: "Grand Central Market, 317 S Broadway, Los Angeles, CA 90013-1207, United States", desc: "Наш трак у Grand Central Market: горячие бургеры, такос и лимонады. Забирайте заказ по коду у окошка.", hours: "Ежедневно 10:00–22:00", popular: ["Бургер «Чеширский»", "Такос с креветками", "Лимонад «Маракуйя»"], mapLabel: "Cheshire Kitchen · Открыто", lat: 34.05066, lng: -118.2488 },
  { id: "taco-cat", name: "Taco Cat", area: "Arts District", cuisine: "Мексиканская • такос и буррито", rating: 4.7, status: "Открыто", distanceKm: 1.2, walkMin: 15, address: "Loop, 1540 Industrial St, Los Angeles, CA 90021, United States", desc: "Яркий трак в Arts District с такос на свежей тортилье, сальсой дня и агуа фреска.", hours: "Ежедневно 11:00–23:00", popular: ["Такос аль пастор", "Буррито с курицей", "Чуррос с корицей"], mapLabel: "Taco Cat · Открыто", lat: 34.03596, lng: -118.23688 },
  { id: "purple-burger", name: "Purple Burger", area: "Echo Park", cuisine: "Бургеры • картошка и шейки", rating: 4.6, status: "Скоро закрытие", distanceKm: 2.8, walkMin: 35, address: "Echo Park, Los Angeles", desc: "Фиолетовый трак у Echo Park: смэш-бургеры, сырная картошка и молочные шейки.", hours: "Ежедневно 12:00–21:00", popular: ["Смэш-бургер", "Картошка с сыром", "Шейк с черникой"] },
  { id: "mint-vegan", name: "Mint Vegan Truck", area: "Silver Lake", cuisine: "Веганская • боулы и салаты", rating: 4.9, status: "Открыто", distanceKm: 3.5, walkMin: 44, address: "Silver Lake, Los Angeles", desc: "Мятный веганский трак в Silver Lake: зелёные боулы, салаты с киноа и смузи.", hours: "Ежедневно 09:00–20:00", popular: ["Боул зелёный", "Салат с киноа", "Смузи манго-мята"], vegan: true },
];
const MAP_FILTERS = ["Все", "Открытые", "Рядом", "Веган"] as const;

const DISHES: Dish[] = [
  { id: "cheshire-burger", name: "Бургер «Чеширский»", desc: "Говяжья котлета, чеддер, карамелизированный лук и фирменный соус на бриоши.", price: 390, rating: 4.9, category: "Бургеры", tags: ["хит"], ingredients: ["Говядина", "Чеддер", "Лук", "Бриошь", "Фирменный соус"], allergens: "Глютен, молоко, яйцо", portion: "320 г", time: "10–15 мин", tint: "#FFF1DC", accent: "#E63946", icon: "burger", popular: true, available: true },
  { id: "double-smoke", name: "Двойной дымный бургер", desc: "Две котлеты на огне, копчёный бекон, маринованные огурцы и дымный соус.", price: 520, rating: 4.8, category: "Бургеры", tags: ["острое", "хит"], ingredients: ["Говядина", "Бекон", "Огурцы", "Чеддер", "Дымный соус"], allergens: "Глютен, молоко", portion: "420 г", time: "12–18 мин", tint: "#FFF7E8", accent: "#7B4B94", icon: "burger", available: true },
  { id: "taco-beef", name: "Такос с говядиной", desc: "Хрустящая тортилья, пряная говядина, томатная сальса и лайм.", price: 290, rating: 4.7, category: "Такос", tags: ["острое"], ingredients: ["Говядина", "Тортилья", "Томаты", "Лайм", "Кинза"], allergens: "Глютен", portion: "180 г", time: "8–12 мин", tint: "#FFF1DC", accent: "#E63946", icon: "taco", popular: true, available: true },
  { id: "taco-shrimp", name: "Такос с креветками", desc: "Обжаренные креветки, авокадо, кукуруза и цитрусовый соус.", price: 340, rating: 4.8, category: "Такос", tags: ["хит"], ingredients: ["Креветки", "Авокадо", "Кукуруза", "Лайм", "Соус"], allergens: "Морепродукты, глютен", portion: "190 г", time: "10–14 мин", tint: "#FFF7E8", accent: "#7B4B94", icon: "taco", available: true },
  { id: "taco-vegan", name: "Такос «Веган»", desc: "Фасоль, запечённые овощи, гуакамоле и хрустящий салат.", price: 270, rating: 4.6, category: "Веган", tags: ["веган"], ingredients: ["Фасоль", "Перец", "Авокадо", "Кукуруза", "Салат"], allergens: "Глютен", portion: "175 г", time: "8–12 мин", tint: "#FFF1DC", accent: "#7B4B94", icon: "vegan", available: true },
  { id: "lemonade", name: "Лимонад «Маракуйя»", desc: "Маракуйя, апельсин, мята и лёд. Освежающий и не слишком сладкий.", price: 190, rating: 4.9, category: "Напитки", tags: ["хит"], ingredients: ["Маракуйя", "Апельсин", "Мята", "Лёд"], allergens: "Нет", portion: "400 мл", time: "5 мин", tint: "#FFF7E8", accent: "#E63946", icon: "drink", popular: true, available: true },
  { id: "mors", name: "Морс клюквенный", desc: "Домашний морс из клюквы с лёгкой кислинкой. Подаётся охлаждённым.", price: 160, rating: 4.7, category: "Напитки", tags: ["веган"], ingredients: ["Клюква", "Вода", "Сахар"], allergens: "Нет", portion: "400 мл", time: "5 мин", tint: "#FFF1DC", accent: "#7B4B94", icon: "drink", available: true },
  { id: "cheesecake", name: "Чизкейк «Нью-Йорк»", desc: "Нежная сливочная основа, ваниль и ягодный топпинг.", price: 240, rating: 4.9, category: "Десерты", tags: ["хит"], ingredients: ["Творожный сыр", "Сливки", "Ваниль", "Ягоды"], allergens: "Глютен, молоко, яйцо", portion: "140 г", time: "5 мин", tint: "#FFF7E8", accent: "#7B4B94", icon: "dessert", popular: true, available: true },
  { id: "donuts", name: "Пончики с глазурью", desc: "Три тёплых пончика с малиновой глазурью и посыпкой.", price: 180, rating: 4.6, category: "Десерты", tags: [], ingredients: ["Тесто", "Малина", "Глазурь", "Посыпка"], allergens: "Глютен, молоко, яйцо", portion: "150 г", time: "7 мин", tint: "#FFF1DC", accent: "#E63946", icon: "dessert", available: true },
  { id: "green-bowl", name: "Боул зелёный", desc: "Киноа, авокадо, огурец, эдамаме и заправка с лаймом.", price: 320, rating: 4.8, category: "Веган", tags: ["веган", "хит"], ingredients: ["Киноа", "Авокадо", "Огурец", "Эдамаме", "Лайм"], allergens: "Соя", portion: "280 г", time: "10 мин", tint: "#FFF7E8", accent: "#7B4B94", icon: "vegan", popular: true, available: true },
  { id: "quinoa-salad", name: "Салат с киноа", desc: "Киноа, запечённая тыква, руккола, орехи и цитрусовая заправка.", price: 310, rating: 4.5, category: "Веган", tags: ["веган"], ingredients: ["Киноа", "Тыква", "Руккола", "Орехи"], allergens: "Орехи", portion: "260 г", time: "10 мин", tint: "#FFF1DC", accent: "#E63946", icon: "vegan", available: true },
  { id: "potato", name: "Картофель по-деревенски", desc: "Хрустящие дольки с паприкой, чесноком и соусом на выбор.", price: 180, rating: 4.7, category: "Бургеры", tags: ["веган"], ingredients: ["Картофель", "Паприка", "Чеснок", "Соус"], allergens: "Нет", portion: "200 г", time: "12 мин", tint: "#FFF7E8", accent: "#E63946", icon: "burger", available: true },
];
const CATEGORIES = ["Все", "Бургеры", "Такос", "Напитки", "Десерты", "Веган"];
const STATUSES = ["Принят", "Готовится", "Готов", "Выдан"];
const PICKUPS = [{ id: "asap", label: "Как можно скорее" }, { id: "15", label: "Через 15 мин" }, { id: "30", label: "Через 30 мин" }, { id: "45", label: "Через 45 мин" }];
const QUEUE_FILTERS = ["Все", "Новые", "Готовятся", "Готовы", "Выданы"] as const;

async function api(action: string, args: any) {
  const res = await fetch("actions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, args }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error || "Не удалось сохранить данные");
  return json.data;
}

// Borderless polish: content sits directly on the page background; only
// selected/active states get an outline. `card` stays as a no-op hook.
const card = "";
const grayBtn = "bg-[var(--purple-soft)] text-[var(--ink)]";
const inputCls = "w-full bg-[var(--input)] text-[var(--ink)]";
const primaryBtn = "text-white disabled:opacity-60";
const primaryStyle = { background: "#E63946" } as React.CSSProperties;
const priceCls = "text-[var(--coral)]";

function DishArt({ dish, big = false, simple = false, h }: { dish: Dish; big?: boolean; simple?: boolean; h?: number }) {
  const Icon = dish.icon === "burger" ? Sandwich : dish.icon === "drink" ? Coffee : dish.icon === "dessert" ? IceCreamCone : dish.icon === "vegan" ? Salad : UtensilsCrossed;
  return (
    <div className="relative w-full overflow-hidden rounded-[18px] bg-[var(--purple-soft)]" style={{ height: h ?? (big ? 210 : simple ? 96 : 128) }}>
      <div className="absolute inset-0 flex items-center justify-center">
        <Icon size={big ? 72 : 44} color="var(--muted)" strokeWidth={1.4} />
      </div>
      {dish.available === false && <span className="absolute left-3 top-3 rounded-full bg-[var(--ink)] px-2.5 py-1 text-[11px] font-bold text-[var(--page)]">Нет в наличии</span>}
    </div>
  );
}
function Stars({ value, onPick }: { value: number; onPick?: (v: number) => void }) {
  return <div className="flex gap-1">{[1,2,3,4,5].map(n => onPick ? <button key={n} type="button" onClick={() => onPick(n)} aria-label={`Оценка ${n}`} className="p-0.5"><Star size={26} fill={n <= value ? "var(--ink)" : "none"} color={n <= value ? "var(--ink)" : "var(--line)"} /></button> : <Star key={n} size={15} fill={n <= value ? "var(--ink)" : "none"} color={n <= value ? "var(--ink)" : "var(--line)"} />)}</div>;
}

// White cat in a black top hat with a ribbon — empty-state mascot.
function CatEmpty({ phrase, small = false }: { phrase: string; small?: boolean }) {
  return (
    <div className={`flex flex-col items-center text-center ${small ? "py-4" : "py-10"}`}>
      <svg width={small ? 84 : 116} height={small ? 84 : 116} viewBox="0 0 120 120" role="img" aria-label="Кот">
        <path d="M34 44 L30 24 L50 36 Z" fill="#FFFFFF" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
        <path d="M86 44 L90 24 L70 36 Z" fill="#FFFFFF" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="60" cy="70" rx="34" ry="30" fill="#FFFFFF" stroke="var(--ink)" strokeWidth="3" />
        <rect x="44" y="6" width="32" height="34" rx="3" fill="#211D1A" />
        <rect x="44" y="32" width="32" height="8" fill="var(--coral)" />
        <ellipse cx="60" cy="42" rx="30" ry="6" fill="#211D1A" />
        <circle cx="48" cy="68" r="3.2" fill="#211D1A" />
        <circle cx="72" cy="68" r="3.2" fill="#211D1A" />
        <path d="M57 78 Q60 76 63 78 Q60 82 57 78 Z" fill="var(--coral)" />
        <path d="M60 80 Q60 85 54 85 M60 80 Q60 85 66 85" fill="none" stroke="#211D1A" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M28 74 L14 71 M29 80 L16 82 M92 74 L106 71 M91 80 L104 82" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <p className="mt-3 max-w-[280px] text-[15px] font-semibold leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">{phrase}</p>
    </div>
  );
}

function TruckMap({ trucks, selectedId, onSelect, dark }: { trucks: TruckPlace[]; selectedId: string | null; onSelect: (t: TruckPlace) => void; dark: boolean }) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<(HTMLElement | null)[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const onMap = trucks.filter(t => t.lat != null && t.lng != null && t.mapLabel);
  const places = onMap.map(t => ({ label: t.mapLabel as string, lat: t.lat as number, lng: t.lng as number }));
  useEffect(() => {
    if (!mapRef.current || places.length === 0) return;
    const rows = rowRefs.current.slice(0, places.length).filter(Boolean) as HTMLElement[];
    const map = mountPlaceListMap(mapRef.current, { places, rows, baseStyle: dark ? "dark" : "light" }, () => setUnavailable(true));
    return () => map?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  let mapIndex = -1;
  return (
    <div>
      {onMap.length > 0 && !unavailable && <div ref={mapRef} className="foodtrac-map h-[340px] w-full overflow-hidden rounded-[20px]" aria-label="Карта фудтраков в Лос-Анджелесе" />}
      {unavailable && <p className="py-4 text-center text-[14px] font-bold text-[var(--muted)]">Карта недоступна</p>}
      {trucks.length === 0 ? <CatEmpty phrase="Траки не найдены. Кот обошёл весь район" /> : (
        <div className="mt-2">{trucks.map(t => {
          const isOnMap = t.lat != null && t.lng != null;
          if (isOnMap) mapIndex += 1;
          const num = isOnMap ? mapIndex + 1 : null;
          const idx = mapIndex;
          return (
            <article key={t.id} ref={isOnMap ? (el) => { rowRefs.current[idx] = el; } : undefined} className={`truck-row border-b border-[var(--line)] ${selectedId === t.id ? "rounded-[16px] outline outline-2 -outline-offset-2 outline-[var(--coral)]" : ""}`}>
              <button onClick={() => onSelect(t)} className="w-full px-1 py-4 text-left" aria-pressed={selectedId === t.id}>
                <p className="flex items-center gap-2.5 font-display text-[17px] font-bold leading-tight text-[var(--ink)]">
                  {num != null && <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-[12px] font-black text-[var(--page)]">{num}</span>}
                  <span className="min-w-0 truncate">{t.name}</span>
                </p>
                <p className="mt-1 truncate text-[13px] text-[var(--muted)]">{t.cuisine} • {t.area}</p>
                <p className="mt-1 truncate text-[12px] text-[var(--muted)]">{t.status} • ★ {t.rating.toFixed(1)} • {t.distanceKm.toFixed(1).replace(".", ",")} км • {t.walkMin} мин пешком{!isOnMap ? " • Не на карте" : ""}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[var(--muted)]"><MapPin size={12} className="shrink-0" /><span className="truncate">{t.address}</span></p>
              </button>
            </article>
          );
        })}</div>
      )}
    </div>
  );
}

export default function App() {
  const [role, setRole] = useState<"guest" | "owner">("guest");
  const [ownerView, setOwnerView] = useState<"dashboard" | "queue" | "menu" | "chat" | "studio" | "truck" | "people" | "reviews">("queue");
  const [view, setView] = useState<"menu" | "cart" | "orders" | "chat" | "badges" | "map" | "profile" | "reviews">("menu");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Все");
  const [cart, setCart] = useState<CartRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [menuRecords, setMenuRecords] = useState<MenuRecord[]>([]);
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(true);
  const [selected, setSelected] = useState<Dish | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [detailNotes, setDetailNotes] = useState("");
  const [toast, setToast] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [promoMsg, setPromoMsg] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pickup, setPickup] = useState("asap");
  const [payment, setPayment] = useState("Картой");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [queueFilter, setQueueFilter] = useState<(typeof QUEUE_FILTERS)[number]>("Все");
  const [showAddDish, setShowAddDish] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Бургеры");
  const [newPrice, setNewPrice] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newDishError, setNewDishError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Dish | null>(null);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [ownerBusy, setOwnerBusy] = useState(false);
  const [ownerMsg, setOwnerMsg] = useState("");
  // Stage 3
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatRecord[]>([]);
  const [chatOrder, setChatOrder] = useState<OrderRecord | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewOrder, setReviewOrder] = useState<OrderRecord | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyBusy, setReplyBusy] = useState(false);
  // Stage 5 — Favorites, Invitations, Owner Promo
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);
  const [favBusy, setFavBusy] = useState(false);
  const [inviteCount, setInviteCount] = useState(2);

  const [promoRecords, setPromoRecords] = useState<PromoRecord[]>([]);
  const [promoBusy, setPromoBusy] = useState(false);
  const [showPromoForm, setShowPromoForm] = useState(false);
  const [newPromoCode, setNewPromoCode] = useState("");
  const [newPromoDiscount, setNewPromoDiscount] = useState("");
  const [newPromoMin, setNewPromoMin] = useState("0");
  const [newPromoActive, setNewPromoActive] = useState(true);
  const [promoFormError, setPromoFormError] = useState("");
  const inviteCodeRef = useRef<HTMLInputElement | null>(null);
  // Stage 4 — Badges, Truck Studio, PDF / TV Menu
  const [truckDesign, setTruckDesign] = useState<TruckDesign>(DEFAULT_TRUCK);
  const [truckDraft, setTruckDraft] = useState<TruckDesign>(DEFAULT_TRUCK);
  const [truckRecordId, setTruckRecordId] = useState<string | null>(null);
  const [designBusy, setDesignBusy] = useState(false);
  const [badgeCelebration, setBadgeCelebration] = useState("");
  const [menuSheet, setMenuSheet] = useState(false);
  const [menuFormat, setMenuFormat] = useState<"pdf" | "tv" | "print">("pdf");
  // Theme / Gamma settings — persisted in records, applied instantly via CSS variables
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME);
  const [themeRecordId, setThemeRecordId] = useState<string | null>(null);
  const [showTheme, setShowTheme] = useState(false);
  const [themeBusy, setThemeBusy] = useState(false);
  const [lang, setLang] = useState<Lang>("ru");
  const [langRecordId, setLangRecordId] = useState<string | null>(null);
  const [langMenu, setLangMenu] = useState<null | "header" | "theme">(null);
  const themeLangRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!langMenu) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (themeLangRef.current?.contains(target)) return;
      setLangMenu(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLangMenu(null); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [langMenu]);
  // Stage 6 — Map of food trucks
  const [mapSearch, setMapSearch] = useState("");
  const [mapFilter, setMapFilter] = useState<(typeof MAP_FILTERS)[number]>("Все");
  const [selectedTruck, setSelectedTruck] = useState<TruckPlace | null>(null);
  const [mapVisible, setMapVisible] = useState(true);
  const [locationRecordId, setLocationRecordId] = useState<string | null>(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationUpdated, setLocationUpdated] = useState("");
  const primaryStyle = { background: theme.accent } as React.CSSProperties;
  const themeVars = getThemeVars(theme);
  const minimalist = !!theme.minimalist;
  function updateTheme(patch: Partial<ThemeSettings>) { const next = { ...theme, ...patch }; setTheme(next); persistTheme(next); }
  async function persistTheme(next: ThemeSettings) {
    setThemeBusy(true);
    try {
      if (themeRecordId) {
        const updated = await api("records.replace", { collection: "theme_settings", id: themeRecordId, value: next });
        setThemeRecordId(updated.id);
      } else {
        const created = await api("records.create", { collection: "theme_settings", value: next, idempotency_key: `theme-settings-${Date.now()}` });
        setThemeRecordId(created.id);
      }
      setTheme(next);
      return true;
    } catch { showToast("Не удалось сохранить тему. Попробуйте ещё раз."); return false; } finally { setThemeBusy(false); }
  }

  async function toggleMinimalist(next: boolean, stay = false) {
    const nextTheme = { ...theme, minimalist: next };
    setTheme(nextTheme);
    if (next && !stay) { if (role === "guest") setView("menu"); else setOwnerView("queue"); }
    const ok = await persistTheme(nextTheme);
    if (ok) showToast(next ? "Минимализм включён" : "Минимализм выключен");
  }
  const tvRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const applyingLangRef = useRef(false);
  useEffect(() => {
    document.documentElement.lang = lang;
    const root = rootRef.current;
    if (!root) return;
    applyingLangRef.current = true;
    applyTranslations(root, lang);
    applyingLangRef.current = false;
    const observer = new MutationObserver(() => {
      if (applyingLangRef.current) return;
      applyingLangRef.current = true;
      applyTranslations(root, lang);
      applyingLangRef.current = false;
    });
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "title", "alt"] });
    return () => observer.disconnect();
  }, [lang]);
  async function changeLang(next: Lang) {
    if (next === lang) return;
    setLang(next);
    try {
      if (langRecordId) {
        const updated = await api("records.replace", { collection: "language_settings", id: langRecordId, value: { lang: next } });
        setLangRecordId(updated.id);
      } else {
        const created = await api("records.create", { collection: "language_settings", value: { lang: next }, idempotency_key: `language-settings-${Date.now()}` });
        setLangRecordId(created.id);
      }
    } catch { showToast("Не удалось сохранить язык. Попробуйте ещё раз."); }
  }

  useEffect(() => { loadAll(); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2600); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { if (!badgeCelebration) return; const t = setTimeout(() => setBadgeCelebration(""), 5200); return () => clearTimeout(t); }, [badgeCelebration]);

  async function loadAll() {
    try {
      const [c, o, m, s, n, ch, rv, td, th, fv, inv, pr, loc, langRec] = await Promise.all([
        api("records.list", { collection: "cart", limit: 100 }),
        api("records.list", { collection: "orders", limit: 100 }),
        api("records.list", { collection: "menu_items", limit: 100 }),
        api("records.list", { collection: "settings", limit: 100 }),
        api("records.list", { collection: "notifications", limit: 100 }),
        api("records.list", { collection: "chat_messages", limit: 100 }),
        api("records.list", { collection: "reviews", limit: 100 }),
        api("records.list", { collection: "truck_design", limit: 100 }),
        api("records.list", { collection: "theme_settings", limit: 100 }),
        api("records.list", { collection: "favorites", limit: 100 }),
        api("records.list", { collection: "invitations", limit: 100 }),
        api("records.list", { collection: "promos", limit: 100 }),
        api("records.list", { collection: "location_settings", limit: 100 }),
        api("records.list", { collection: "language_settings", limit: 100 }),
      ]);
      const savedLangs = langRec.records || [];
      if (savedLangs.length > 0) { setLangRecordId(savedLangs[0].id); const savedLang = savedLangs[0].value.lang; if (savedLang === "ru" || savedLang === "en" || savedLang === "es") setLang(savedLang); }
      const savedThemes = th.records || [];
      if (savedThemes.length > 0) {
        setThemeRecordId(savedThemes[0].id);
        const saved = savedThemes[0].value as { mode?: string; accent?: string; minimalist?: boolean };
        // Migrate the removed purple-night theme to Dark + purple accent;
        // accents that no longer exist fall back to coral.
        const migrated: ThemeSettings = saved.mode === "violet-night"
          ? { mode: "dark", accent: "#9B5CFF", minimalist: !!saved.minimalist }
          : { mode: saved.mode === "dark" ? "dark" : "light", accent: ACCENTS.some(a => a.id === saved.accent) ? (saved.accent as string) : DEFAULT_THEME.accent, minimalist: !!saved.minimalist };
        setTheme(migrated);
      }
      setCart(c.records || []);
      setOrders(o.records || []);
      setMenuRecords(m.records || []);
      const settings = s.records || [];
      if (settings.length > 0) { setSettingsId(settings[0].id); setIsOpen(settings[0].value.open !== false); }
      setFavorites(fv.records || []);
      const inviteRecords = inv.records || [];
      if (inviteRecords.length > 0) { setInviteCount(Math.max(0, inviteRecords[0].value.count ?? 2)); }
      setPromoRecords(pr.records || []);
      const locationRecords = loc.records || [];
      if (locationRecords.length > 0) { setLocationRecordId(locationRecords[0].id); setMapVisible(locationRecords[0].value.visible !== false); setLocationUpdated(locationRecords[0].value.updatedLabel || ""); }
      setNotifications(n.records || []);
      setChatMessages(ch.records || []);
      setReviews(rv.records || []);
      const designs = td.records || [];
      if (designs.length > 0) {
        const saved = designs[0].value as TruckDesign;
        const merged = { ...DEFAULT_TRUCK, ...saved, name: (saved.name || "").trim() ? saved.name : DEFAULT_TRUCK.name };
        setTruckRecordId(designs[0].id);
        setTruckDesign(merged);
        setTruckDraft(merged);
      }
      setLoadError("");
    } catch { setLoadError("Сохранённые данные пока недоступны. Корзина и заказы появятся после восстановления связи."); }
  }

  async function createNotification(audience: "guest" | "owner", kind: string, text: string, orderId?: string, orderNumber?: string) {
    try {
      const created = await api("records.create", { collection: "notifications", value: { audience, kind, text, orderId, orderNumber, read: false, createdLabel: new Date().toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) }, idempotency_key: `notif-${audience}-${kind}-${orderId || "general"}-${Date.now()}-${Math.floor(Math.random() * 100000)}` });
      setNotifications(prev => [...prev, created]);
    } catch { /* уведомления не блокируют основной поток */ }
  }

  const effectiveDishes = useMemo(() => {
    const byId = new Map<string, Dish>();
    for (const d of DISHES) byId.set(d.id, { ...d, available: d.available !== false });
    for (const rec of menuRecords) {
      const v = rec.value;
      if (!v.dishId) continue;
      if (v.custom) {
        if (v.deleted) { byId.delete(v.dishId); continue; }
        byId.set(v.dishId, { id: v.dishId, name: v.name || "Новое блюдо", desc: v.desc || "", price: v.price ?? 0, rating: v.rating ?? 4.8, category: v.category || "Бургеры", tags: v.tags || [], ingredients: v.ingredients || [], allergens: v.allergens || "Уточняйте", portion: v.portion || "—", time: v.time || "10 мин", tint: v.tint || "#FFF7E8", accent: v.accent || "#E63946", icon: v.icon || "burger", popular: v.popular || false, available: v.available !== false, custom: true });
        continue;
      }
      const base = byId.get(v.dishId);
      if (!base) continue;
      if (v.deleted) { byId.delete(v.dishId); continue; }
      byId.set(v.dishId, { ...base, name: v.name ?? base.name, desc: v.desc ?? base.desc, price: v.price ?? base.price, category: v.category ?? base.category, available: v.available ?? base.available });
    }
    return Array.from(byId.values());
  }, [menuRecords]);

  function dishById(id: string) { return effectiveDishes.find(d => d.id === id)!; }
  function cartQty(dishId: string) { return cart.find(r => r.value.dishId === dishId)?.value.qty || 0; }
  function showToast(msg: string) { setToast(msg); }

  // Stage 5 derived data + actions
  const favoriteIds = useMemo(() => new Set(favorites.map(f => f.value.targetId)), [favorites]);
  const isFavorite = (targetId: string) => favoriteIds.has(targetId);
  const favoriteDishes = useMemo(() => effectiveDishes.filter(d => favoriteIds.has(d.id)), [effectiveDishes, favoriteIds]);
  async function toggleFavorite(targetId: string, kind: "dish" | "truck", label: string) {
    if (favBusy) return;
    setFavBusy(true);
    try {
      const existing = favorites.find(f => f.value.targetId === targetId);
      if (existing) {
        await api("records.delete", { collection: "favorites", id: existing.id });
        setFavorites(prev => prev.filter(f => f.id !== existing.id));
        showToast(`Удалено из избранного: ${label}`);
      } else {
        const created = await api("records.create", { collection: "favorites", value: { targetId, kind }, idempotency_key: `favorite-${targetId}-${Date.now()}` });
        setFavorites(prev => [...prev, created]);
        showToast(`В избранном: ${label}`);
      }
    } catch { showToast("Не удалось обновить избранное. Попробуйте ещё раз."); } finally { setFavBusy(false); }
  }
  const heartBtn = (targetId: string, kind: "dish" | "truck", label: string) => (
    <button type="button" disabled={favBusy} onClick={e => { e.stopPropagation(); toggleFavorite(targetId, kind, label); }} aria-label={isFavorite(targetId) ? `Убрать из избранного: ${label}` : `В избранное: ${label}`} aria-pressed={isFavorite(targetId)} className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface)]/85">
      <Heart size={21} color={isFavorite(targetId) ? theme.accent : "var(--muted)"} fill={isFavorite(targetId) ? theme.accent : "none"} />
    </button>
  );
  function copyInviteCode() {
    const el = inviteCodeRef.current;
    if (el) { el.focus(); el.select(); el.setSelectionRange(0, el.value.length); }
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    showToast(ok ? "Код скопирован" : `Код: ${INVITE_CODE}`);
  }
  const effectivePromos = useMemo<Promo[]>(() => {
    const byCode = new Map<string, Promo>();
    for (const p of DEFAULT_PROMOS) byCode.set(p.code, { ...p });
    for (const rec of promoRecords) {
      const code = (rec.value.code || "").trim().toUpperCase();
      if (!code) continue;
      if (rec.value.deleted) { byCode.delete(code); continue; }
      byCode.set(code, { code, discount: rec.value.discount, minOrder: rec.value.minOrder || 0, active: rec.value.active !== false, custom: rec.value.custom });
    }
    return Array.from(byCode.values());
  }, [promoRecords]);
  const firstActivePromo = effectivePromos.find(p => p.active) || null;
  const appliedPromo = appliedPromoCode ? effectivePromos.find(p => p.code === appliedPromoCode && p.active) || null : null;
  const promoUsage = (code: string) => orders.filter(o => (o.value.promoCode || "").toUpperCase() === code).length;
  async function savePromo(promo: Promo, patch: Partial<PromoRecord["value"]>) {
    setPromoBusy(true);
    try {
      const existing = promoRecords.find(r => (r.value.code || "").toUpperCase() === promo.code);
      const value = { ...promo, ...patch, code: promo.code };
      if (existing) {
        const updated = await api("records.replace", { collection: "promos", id: existing.id, value });
        setPromoRecords(prev => prev.map(r => r.id === existing.id ? updated : r));
      } else {
        const created = await api("records.create", { collection: "promos", value, idempotency_key: `promo-${promo.code}-${Date.now()}` });
        setPromoRecords(prev => [...prev, created]);
      }
      setOwnerMsg("Промокоды сохранены");
      return true;
    } catch { showToast("Не удалось сохранить промокод. Попробуйте ещё раз."); return false; } finally { setPromoBusy(false); }
  }
  async function deletePromo(promo: Promo) {
    const ok = await savePromo(promo, { deleted: true, active: false });
    if (ok) { if (appliedPromoCode === promo.code) setAppliedPromoCode(null); setOwnerMsg(`Промокод ${promo.code} удалён`); }
  }
  async function createPromo() {
    const code = newPromoCode.trim().toUpperCase().replace(/\s+/g, "");
    const discount = Math.round(Number(newPromoDiscount));
    const minOrder = Math.max(0, Math.round(Number(newPromoMin) || 0));
    if (!code) { setPromoFormError("Укажите код промокода."); return; }
    if (!Number.isFinite(discount) || discount <= 0 || discount > 90) { setPromoFormError("Укажите скидку от 1 до 90%."); return; }
    if (effectivePromos.some(p => p.code === code)) { setPromoFormError("Такой промокод уже есть."); return; }
    setPromoFormError("");
    const ok = await savePromo({ code, discount, minOrder, active: newPromoActive, custom: true }, {});
    if (ok) { setNewPromoCode(""); setNewPromoDiscount(""); setNewPromoMin("0"); setNewPromoActive(true); setShowPromoForm(false); setOwnerMsg(`Промокод ${code} создан`); }
  }

  async function toggleOpen() {
    const next = !isOpen;
    setOwnerBusy(true);
    try {
      if (settingsId) {
        const updated = await api("records.replace", { collection: "settings", id: settingsId, value: { open: next } });
        setSettingsId(updated.id);
      } else {
        const created = await api("records.create", { collection: "settings", value: { open: next }, idempotency_key: `settings-open-${Date.now()}` });
        setSettingsId(created.id);
      }
      setIsOpen(next);
      setOwnerMsg(next ? "Трак открыт" : "Трак закрыт");
    } catch { showToast("Не удалось изменить статус. Попробуйте ещё раз."); } finally { setOwnerBusy(false); }
  }

  async function persistLocation(visible: boolean, updatedLabel = locationUpdated) {
    setLocationBusy(true);
    try {
      const value = { visible, locationText: TRUCKS[0].address, updatedLabel };
      if (locationRecordId) {
        const updated = await api("records.replace", { collection: "location_settings", id: locationRecordId, value });
        setLocationRecordId(updated.id);
      } else {
        const created = await api("records.create", { collection: "location_settings", value, idempotency_key: `location-settings-${Date.now()}` });
        setLocationRecordId(created.id);
      }
      setMapVisible(visible);
      setLocationUpdated(updatedLabel);
      return true;
    } catch { showToast("Не удалось сохранить локацию. Попробуйте ещё раз."); return false; } finally { setLocationBusy(false); }
  }
  async function toggleMapVisible() {
    const next = !mapVisible;
    const ok = await persistLocation(next);
    if (ok) setOwnerMsg(next ? "Трак показывается на карте гостей" : "Трак скрыт с карты гостей");
  }
  async function refreshLocation() {
    const label = new Date().toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    const ok = await persistLocation(mapVisible, label);
    if (ok) showToast("Локация обновлена");
  }

  async function saveMenuPatch(dish: Dish, patch: Partial<MenuRecord["value"]>) {
    setOwnerBusy(true);
    try {
      const existing = menuRecords.find(r => r.value.dishId === dish.id);
      if (existing) {
        const updated = await api("records.replace", { collection: "menu_items", id: existing.id, value: { ...existing.value, ...patch } });
        setMenuRecords(prev => prev.map(r => r.id === existing.id ? updated : r));
      } else {
        const created = await api("records.create", { collection: "menu_items", value: { dishId: dish.id, ...patch }, idempotency_key: `menu-${dish.id}-${Date.now()}` });
        setMenuRecords(prev => [...prev, created]);
      }
      setOwnerMsg("Меню сохранено");
    } catch { showToast("Не удалось сохранить меню. Попробуйте ещё раз."); } finally { setOwnerBusy(false); }
  }

  async function commitPrice(dish: Dish) {
    const raw = priceDrafts[dish.id];
    if (raw === undefined) return;
    const parsed = Math.round(Number(raw));
    setPriceDrafts(prev => { const n = { ...prev }; delete n[dish.id]; return n; });
    if (!Number.isFinite(parsed) || parsed <= 0) { showToast("Укажите цену больше нуля"); return; }
    if (parsed === dish.price) return;
    await saveMenuPatch(dish, { price: parsed });
  }

  async function createDish() {
    const price = Math.round(Number(newPrice));
    if (!newName.trim()) { setNewDishError("Укажите название блюда."); return; }
    if (!Number.isFinite(price) || price <= 0) { setNewDishError("Укажите цену больше нуля."); return; }
    setNewDishError(""); setOwnerBusy(true);
    const dishId = `custom-${Date.now()}`;
    try {
      const created = await api("records.create", { collection: "menu_items", value: { dishId, custom: true, name: newName.trim(), desc: newDesc.trim(), price, category: newCategory, available: true, rating: 4.8, tags: [], ingredients: [], allergens: "Уточняйте", portion: "—", time: "10 мин", tint: "#FFF7E8", accent: "#E63946", icon: newCategory === "Напитки" ? "drink" : newCategory === "Десерты" ? "dessert" : newCategory === "Веган" ? "vegan" : newCategory === "Такос" ? "taco" : "burger" }, idempotency_key: `menu-custom-${dishId}` });
      setMenuRecords(prev => [...prev, created]);
      setNewName(""); setNewPrice(""); setNewDesc(""); setNewCategory("Бургеры"); setShowAddDish(false);
      setOwnerMsg("Блюдо добавлено в меню");
      setOwnerView("menu");
    } catch { setNewDishError("Не удалось добавить блюдо. Попробуйте ещё раз."); } finally { setOwnerBusy(false); }
  }

  async function deleteDish(dish: Dish) {
    setOwnerBusy(true);
    try {
      const existing = menuRecords.find(r => r.value.dishId === dish.id);
      if (dish.custom && existing) {
        await api("records.delete", { collection: "menu_items", id: existing.id });
        setMenuRecords(prev => prev.filter(r => r.id !== existing.id));
      } else if (existing) {
        const updated = await api("records.replace", { collection: "menu_items", id: existing.id, value: { ...existing.value, deleted: true } });
        setMenuRecords(prev => prev.map(r => r.id === existing.id ? updated : r));
      } else {
        const created = await api("records.create", { collection: "menu_items", value: { dishId: dish.id, deleted: true }, idempotency_key: `menu-deleted-${dish.id}-${Date.now()}` });
        setMenuRecords(prev => [...prev, created]);
      }
      setOwnerMsg("Блюдо удалено");
      setConfirmDelete(null);
    } catch { showToast("Не удалось удалить блюдо."); } finally { setOwnerBusy(false); }
  }

  async function addToCart(dish: Dish, qty: number, notes = "") {
    if (!isOpen) { showToast("Трак сейчас закрыт"); return; }
    if (dish.available === false) { showToast("Блюдо временно недоступно"); return; }
    setBusy(true);
    try {
      const existing = cart.find(r => r.value.dishId === dish.id);
      if (existing) {
        const updated = await api("records.replace", { collection: "cart", id: existing.id, value: { dishId: dish.id, qty: existing.value.qty + qty, notes: notes || existing.value.notes || "" } });
        setCart(prev => prev.map(r => r.id === existing.id ? updated : r));
      } else {
        const created = await api("records.create", { collection: "cart", value: { dishId: dish.id, qty, notes }, idempotency_key: `cart-${dish.id}-${Date.now()}` });
        setCart(prev => [...prev, created]);
      }
      showToast(`${dish.name} — в корзине`);
      setSelected(null);
    } catch (e) { showToast("Не удалось добавить. Попробуйте ещё раз."); } finally { setBusy(false); }
  }
  async function setQty(record: CartRecord, qty: number) {
    if (qty <= 0) return removeItem(record);
    setBusy(true);
    try { const updated = await api("records.replace", { collection: "cart", id: record.id, value: { ...record.value, qty } }); setCart(prev => prev.map(r => r.id === record.id ? updated : r)); } catch { showToast("Не удалось изменить количество"); } finally { setBusy(false); }
  }
  async function removeItem(record: CartRecord) {
    setBusy(true);
    try { await api("records.delete", { collection: "cart", id: record.id }); setCart(prev => prev.filter(r => r.id !== record.id)); } catch { showToast("Не удалось удалить блюдо"); } finally { setBusy(false); }
  }
  const cartDetailed = useMemo(() => cart.map(r => ({ record: r, dish: dishById(r.value.dishId) })).filter(x => x.dish), [cart, effectiveDishes]);
  const cartCount = cart.reduce((s, r) => s + r.value.qty, 0);
  const subtotal = cartDetailed.reduce((s, x) => s + x.dish.price * x.record.value.qty, 0);
  const discount = appliedPromo && subtotal >= appliedPromo.minOrder ? Math.round(subtotal * appliedPromo.discount / 100) : 0;
  const total = Math.max(0, subtotal - discount) + (subtotal > 0 ? 30 : 0);
  const filtered = effectiveDishes.filter(d => (category === "Все" || (category === "Избранное" ? favoriteIds.has(d.id) : d.category === category)) && (d.name.toLowerCase().includes(search.toLowerCase()) || d.desc.toLowerCase().includes(search.toLowerCase())));

  const stats = useMemo(() => {
    const revenue = orders.reduce((s, o) => s + (o.value.total || 0), 0);
    return { count: orders.length, revenue, avg: orders.length ? Math.round(revenue / orders.length) : 0, queue: orders.filter(o => o.value.status < 3).length };
  }, [orders]);
  const queueFiltered = useMemo(() => {
    const all = [...orders].reverse();
    if (queueFilter === "Новые") return all.filter(o => o.value.status === 0);
    if (queueFilter === "Готовятся") return all.filter(o => o.value.status === 1);
    if (queueFilter === "Готовы") return all.filter(o => o.value.status === 2);
    if (queueFilter === "Выданы") return all.filter(o => o.value.status === 3);
    return all;
  }, [orders, queueFilter]);

  // Stage 3 derived data
  const myNotifications = useMemo(() => [...notifications].filter(n => n.value.audience === role).reverse(), [notifications, role]);
  const unreadCount = myNotifications.filter(n => !n.value.read).length;
  const allReviews = useMemo(() => {
    const saved = reviews.map(r => ({ id: r.id, name: r.value.name, rating: r.value.rating, text: r.value.text, createdLabel: r.value.createdLabel, reply: r.value.reply, demo: false as const, orderId: r.value.orderId }));
    return [...saved, ...DEMO_REVIEWS.map(d => ({ ...d, orderId: "" }))];
  }, [reviews]);
  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 4.8;
    const sum = allReviews.reduce((s, r) => s + r.rating, 0);
    return Math.round((sum / allReviews.length) * 10) / 10;
  }, [allReviews, reviews.length]);
  const chatForOrder = (orderId: string) => chatMessages.filter(m => m.value.orderId === orderId);
  const hasReviewFor = (orderId: string) => reviews.some(r => r.value.orderId === orderId);

  // Stage 4 — badges derived from saved orders, items and reviews
  const pickedUpCount = orders.filter(o => o.value.status === 3).length;
  const categoryQty = (categoryName: string) => orders.reduce((sum, o) => sum + o.value.items.reduce((s, it) => {
    const d = effectiveDishes.find(x => x.id === it.dishId);
    return s + (d && d.category === categoryName ? it.qty : 0);
  }, 0), 0);
  const badgeDefs = useMemo(() => {
    const tacoQty = categoryQty("Такос");
    const dessertQty = categoryQty("Десерты");
    const veganQty = categoryQty("Веган");
    return [
      { id: "first", name: "Первый заказ", desc: "Ваш первый заказ у трака", icon: "trophy" as const, current: 1, target: 1, unlocked: true },
      { id: "gourmet", name: "Гурман", desc: "Оформите 5 заказов", icon: "star" as const, current: Math.min(orders.length, 5), target: 5, unlocked: orders.length >= 5 },
      { id: "regular", name: "Постоянный гость", desc: "Оформите 10 заказов", icon: "heart" as const, current: Math.min(orders.length, 10), target: 10, unlocked: orders.length >= 10 },
      { id: "taco", name: "Любитель тако", desc: "Закажите 5 такос", icon: "taco" as const, current: Math.min(tacoQty, 5), target: 5, unlocked: tacoQty >= 5 },
      { id: "sweet", name: "Сладкоежка", desc: "Закажите 5 десертов", icon: "dessert" as const, current: Math.min(dessertQty, 5), target: 5, unlocked: dessertQty >= 5 },
      { id: "vegan", name: "Веган-герой", desc: "Закажите 5 веганских блюд", icon: "vegan" as const, current: Math.min(veganQty, 5), target: 5, unlocked: veganQty >= 5 },
      { id: "review", name: "Отзыв месяца", desc: "Оставьте отзыв о заказе", icon: "review" as const, current: Math.min(reviews.length, 1), target: 1, unlocked: reviews.length >= 1 },
      { id: "friend", name: "Друг трака", desc: "Пригласите 5 друзей", icon: "friend" as const, current: Math.min(inviteCount, 5), target: 5, unlocked: inviteCount >= 5 },
    ];
  }, [orders, reviews, effectiveDishes, inviteCount]);
  const unlockedBadges = badgeDefs.filter(b => b.unlocked);
  const badgePoints = unlockedBadges.length * 50 + orders.length * 10 + pickedUpCount * 10 + reviews.length * 15;
  const rankStars = Math.min(5, Math.max(2, 2 + Math.floor(unlockedBadges.length / 3)));
  const topGuests = useMemo(() => {
    const byName = new Map<string, { name: string; orders: number; picked: number }>();
    for (const o of orders) {
      const key = (o.value.name || "Гость").trim() || "Гость";
      const cur = byName.get(key) || { name: key, orders: 0, picked: 0 };
      cur.orders += 1; if (o.value.status === 3) cur.picked += 1;
      byName.set(key, cur);
    }
    return Array.from(byName.values()).sort((a, b) => b.orders - a.orders || b.picked - a.picked).slice(0, 3);
  }, [orders]);
  function badgeIcon(id: string) {
    const c = "var(--ink)";
    if (id === "trophy") return <Trophy size={24} color={c} />;
    if (id === "heart") return <Heart size={24} color={c} />;
    if (id === "taco") return <UtensilsCrossed size={24} color={c} />;
    if (id === "dessert") return <IceCreamCone size={24} color={c} />;
    if (id === "vegan") return <Salad size={24} color={c} />;
    if (id === "review") return <MessageCircle size={24} color={c} />;
    if (id === "friend") return <HandPlatter size={24} color={c} />;
    return <Star size={24} color={c} />;
  }
  async function saveTruckDesign() {
    const clean: TruckDesign = { body: truckDraft.body, awning: truckDraft.awning, logo: truckDraft.logo, name: truckDraft.name.trim() || DEFAULT_TRUCK.name, slogan: truckDraft.slogan.trim() || DEFAULT_TRUCK.slogan };
    setDesignBusy(true);
    try {
      if (truckRecordId) {
        const updated = await api("records.replace", { collection: "truck_design", id: truckRecordId, value: clean });
        setTruckRecordId(updated.id);
      } else {
        const created = await api("records.create", { collection: "truck_design", value: clean, idempotency_key: `truck-design-${Date.now()}` });
        setTruckRecordId(created.id);
      }
      setTruckDesign(clean); setTruckDraft(clean); setOwnerMsg("Дизайн трака сохранён");
    } catch { showToast("Не удалось сохранить дизайн. Попробуйте ещё раз."); } finally { setDesignBusy(false); }
  }
  function openTvFullscreen() {
    const el = tvRef.current;
    if (el && el.requestFullscreen) { el.requestFullscreen().catch(() => { /* полноэкранный режим недоступен в этом окне */ }); }
  }

  async function markAllNotificationsRead() {
    const unread = myNotifications.filter(n => !n.value.read);
    if (unread.length === 0) return;
    setBusy(true);
    try {
      for (const n of unread) {
        const updated = await api("records.replace", { collection: "notifications", id: n.id, value: { ...n.value, read: true } });
        setNotifications(prev => prev.map(x => x.id === n.id ? updated : x));
      }
      showToast("Все уведомления прочитаны");
    } catch { showToast("Не удалось обновить уведомления"); } finally { setBusy(false); }
  }

  async function sendChatMessage(textRaw: string, order: OrderRecord | null, sender: "guest" | "owner") {
    const text = textRaw.trim();
    if (!text || !order) return;
    setChatBusy(true);
    try {
      const created = await api("records.create", { collection: "chat_messages", value: { orderId: order.id, orderNumber: order.value.number, sender, text, createdLabel: new Date().toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) }, idempotency_key: `chat-${order.id}-${sender}-${Date.now()}-${Math.floor(Math.random() * 100000)}` });
      setChatMessages(prev => [...prev, created]);
      setChatInput("");
      const other: "guest" | "owner" = sender === "guest" ? "owner" : "guest";
      const who = sender === "guest" ? "Гость" : "Трак";
      await createNotification(other, "chat", `${who}: ${text}`, order.id, order.value.number);
      if (sender === "guest") {
        const orderSnapshot = order;
        setTimeout(async () => {
          try {
            const reply = await api("records.create", { collection: "chat_messages", value: { orderId: orderSnapshot.id, orderNumber: orderSnapshot.value.number, sender: "owner", text: "Поняли, готовим! Напишем, как будет готово.", createdLabel: new Date().toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) }, idempotency_key: `chat-auto-${orderSnapshot.id}-${Date.now()}-${Math.floor(Math.random() * 100000)}` });
            setChatMessages(prev => [...prev, reply]);
            await createNotification("guest", "chat", `Трак: Поняли, готовим! Напишем, как будет готово.`, orderSnapshot.id, orderSnapshot.value.number);
          } catch { /* автоответ не блокирует чат */ }
        }, 3000);
      }
    } catch { showToast("Не удалось отправить сообщение"); } finally { setChatBusy(false); }
  }

  async function submitReview() {
    if (!reviewOrder) return;
    if (!reviewText.trim()) { setReviewError("Напишите пару слов о заказе."); return; }
    setReviewError(""); setReviewBusy(true);
    try {
      const created = await api("records.create", { collection: "reviews", value: { orderId: reviewOrder.id, orderNumber: reviewOrder.value.number, name: reviewOrder.value.name || "Гость", rating: reviewRating, text: reviewText.trim(), createdLabel: new Date().toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) }, idempotency_key: `review-${reviewOrder.id}-${Date.now()}` });
      setReviews(prev => [...prev, created]);
      await createNotification("owner", "review", `Новый отзыв: ${reviewRating} ★ от ${created.value.name} — ${created.value.text}`, reviewOrder.id, reviewOrder.value.number);
      setReviewOrder(null); setReviewText(""); setReviewRating(5);
      showToast("Спасибо за отзыв!");
    } catch { setReviewError("Не удалось отправить отзыв. Попробуйте ещё раз."); } finally { setReviewBusy(false); }
  }

  async function saveReply(reviewId: string) {
    const text = (replyDrafts[reviewId] || "").trim();
    const rec = reviews.find(r => r.id === reviewId);
    if (!text || !rec) return;
    setReplyBusy(true);
    try {
      const updated = await api("records.replace", { collection: "reviews", id: reviewId, value: { ...rec.value, reply: text } });
      setReviews(prev => prev.map(r => r.id === reviewId ? updated : r));
      setReplyDrafts(prev => { const n = { ...prev }; delete n[reviewId]; return n; });
      setOwnerMsg("Ответ на отзыв сохранён");
    } catch { showToast("Не удалось сохранить ответ"); } finally { setReplyBusy(false); }
  }

  function applyPromo() {
    const code = promoInput.trim().toUpperCase();
    const promo = effectivePromos.find(p => p.code === code);
    if (!promo) { setAppliedPromoCode(null); setPromoMsg("Промокод не найден. Проверьте код."); return; }
    if (!promo.active) { setAppliedPromoCode(null); setPromoMsg("Этот промокод сейчас неактивен."); return; }
    if (subtotal < promo.minOrder) { setAppliedPromoCode(null); setPromoMsg(`Промокод ${promo.code} действует от ${promo.minOrder} ₽. Сейчас в корзине ${subtotal} ₽.`); return; }
    setAppliedPromoCode(promo.code);
    setPromoMsg(`Промокод применён: скидка ${promo.discount}%`);
  }
  async function checkout() {
    if (!name.trim() || !phone.trim()) { setFormError("Укажите имя и телефон, чтобы мы могли передать заказ."); return; }
    if (cartDetailed.length === 0) { setFormError("Корзина пуста."); return; }
    setFormError(""); setBusy(true);
    const orderNumber = `#FT-${1042 + orders.length}`;
    const orderValue: OrderValue = { number: orderNumber, code: orders.length === 0 ? "4821" : String(1000 + Math.floor(Math.random() * 9000)), status: 0, items: cartDetailed.map(x => ({ dishId: x.dish.id, name: x.dish.name, qty: x.record.value.qty, price: x.dish.price, notes: x.record.value.notes })), total, subtotal, discount, name: name.trim(), phone: phone.trim(), pickup: PICKUPS.find(p => p.id === pickup)?.label || "Как можно скорее", payment, comment: comment.trim(), promoCode: discount > 0 && appliedPromo ? appliedPromo.code : undefined, createdLabel: new Date().toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) };
    try {
      const created = await api("records.create", { collection: "orders", value: orderValue, idempotency_key: `order-${Date.now()}` });
      setOrders(prev => [...prev, created]);
      for (const r of cart) { await api("records.delete", { collection: "cart", id: r.id }); }
      setCart([]); setAppliedPromoCode(null); setPromoInput(""); setComment(""); setPromoMsg("");
      await createNotification("owner", "order", `Новый заказ ${orderNumber} от ${orderValue.name} на ${orderValue.total} ₽`, created.id, orderNumber);
      showToast(`Заказ ${orderNumber} оформлен`);
      setView("orders");
    } catch (e) { setFormError("Не удалось оформить заказ. Проверьте связь и попробуйте ещё раз."); } finally { setBusy(false); }
  }
  async function advanceOrder(order: OrderRecord) {
    if (order.value.status >= 3) return;
    const pickedBefore = orders.filter(o => o.value.status === 3).length;
    setBusy(true);
    try { const updated = await api("records.replace", { collection: "orders", id: order.id, value: { ...order.value, status: order.value.status + 1 } }); setOrders(prev => prev.map(o => o.id === order.id ? updated : o)); await createNotification("guest", "status", `Заказ ${order.value.number}: статус изменён на «${STATUSES[updated.value.status]}»`, order.id, order.value.number); if (updated.value.status === 3 && pickedBefore === 0) setBadgeCelebration("Первый заказ"); showToast(`Статус: ${STATUSES[updated.value.status]}`); } catch { showToast("Не удалось обновить статус"); } finally { setBusy(false); }
  }
  function openDetail(dish: Dish) { setSelected(dish); setDetailQty(1); setDetailNotes(""); }
  function handleAddClick(dish: Dish, qty = 1, notes = "") {
    if (!isOpen) { showToast("Трак сейчас закрыт"); return; }
    if (dish.available === false) { showToast("Блюдо временно недоступно"); return; }
    addToCart(dish, qty, notes);
  }

  const visibleTrucks = TRUCKS
    .filter(t => t.id !== "cheshire" || mapVisible)
    .filter(t => mapFilter === "Все" ? true : mapFilter === "Открытые" ? t.status === "Открыто" : mapFilter === "Рядом" ? t.distanceKm < 2 : !!t.vegan)
    .filter(t => (t.name + " " + t.cuisine + " " + t.area).toLowerCase().includes(mapSearch.trim().toLowerCase()));

  const title = role === "owner" ? (ownerView === "dashboard" ? "Статистика" : ownerView === "queue" ? "Сейчас" : ownerView === "chat" ? "Чат" : ownerView === "studio" ? "Студия дизайна" : ownerView === "truck" ? "Мой трак" : ownerView === "people" ? "Люди" : ownerView === "reviews" ? "Отзывы" : "Меню блюд") : view === "menu" ? "Меню" : view === "cart" ? "Корзина" : view === "chat" ? "Чат" : view === "badges" ? "Значки и приглашения" : view === "map" ? "Карта" : view === "profile" ? "Моё" : view === "reviews" ? "Отзывы" : "Заказы";
  const currentLang = LANG_OPTIONS.find(l => l.id === lang) || LANG_OPTIONS[0];
  const langMenuList = (variant: "header" | "theme") => {
    const open = langMenu === variant;
    return (
      <div role="listbox" aria-label="Язык" aria-hidden={!open} className={`absolute top-[calc(100%+8px)] z-50 rounded-[18px] border border-[var(--line)] bg-[var(--surface)] p-1.5 shadow-[0_16px_40px_rgba(43,26,18,0.22)] transition-all duration-150 ${variant === "theme" ? "left-0 right-0 origin-top" : "right-0 w-[228px] max-w-[calc(100vw-2rem)] origin-top-right"} ${open ? "visible translate-y-0 scale-100 opacity-100" : "pointer-events-none invisible -translate-y-1 scale-95 opacity-0"}`}>
        {LANG_OPTIONS.map(o => {
          const active = o.id === lang;
          return (
            <button key={o.id} type="button" role="option" aria-selected={active} tabIndex={open ? 0 : -1} onClick={() => { setLangMenu(null); changeLang(o.id); }} className={`flex min-h-[44px] w-full items-center gap-2 rounded-[12px] px-3 py-2.5 text-left text-[14px] font-bold ${active ? "text-white" : "text-[var(--ink)]"}`} style={active ? primaryStyle : undefined}>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{`${o.flag} ${o.name} — ${o.code}`}</span>
              {active && <Check size={18} className="shrink-0" />}
            </button>
          );
        })}
      </div>
    );
  };
  const bellBtn = (
    <button onClick={() => setShowNotifications(true)} className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--purple-soft)] text-[var(--ink)]" aria-label="Открыть уведомления">
      <Bell size={21} />
      {unreadCount > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[var(--coral)] ring-2 ring-[var(--surface)]" />}
    </button>
  );
  const chatList = [...orders].reverse();
  const chatListView = (
    <div>
      <p className="text-[14px] text-[var(--muted)]">Чаты по заказам. Выберите заказ, чтобы написать или прочитать сообщения.</p>
      {chatList.length === 0 ? <CatEmpty phrase="Чатов пока нет. Кот ждёт первый заказ" /> : (
        <div className="mt-2">{chatList.map(o => { const msgs = chatForOrder(o.id); const last = msgs[msgs.length - 1]; return (
          <button key={o.id} onClick={() => setChatOrder(o)} className="w-full border-b border-[var(--line)] px-1 py-4 text-left">
            <div className="flex items-start justify-between gap-2"><p className="font-display text-[16px] font-black text-[var(--ink)]">{o.value.number} • <span className="[overflow-wrap:anywhere]">{o.value.name}</span></p><span className="shrink-0 rounded-full bg-[var(--purple-soft)] px-2 py-1 text-[11px] font-bold text-[var(--lavender)] border border-[var(--line)]">{STATUSES[o.value.status]}</span></div>
            <p className="mt-2 text-[13px] text-[var(--muted)] [overflow-wrap:anywhere]">{last ? `${last.value.sender === "guest" ? "Гость" : "Трак"}: ${last.value.text}` : "Нет сообщений — напишите первым"}</p>
            <p className="mt-1 text-[12px] text-[var(--muted)]">{last ? last.value.createdLabel : o.value.createdLabel} • {msgs.length > 0 ? `${msgs.length} сообщ.` : "Новый чат"}</p>
          </button>
        ); })}</div>
      )}
    </div>
  );

  const listRow = (icon: React.ReactNode, label: string, onClick: () => void, sub?: string, badge?: number, dot?: boolean) => (
    <button key={label} onClick={onClick} className="flex w-full items-center gap-3 border-b border-[var(--line)] px-1 py-3.5 text-left">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--purple-soft)] text-[var(--ink)]">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block font-display text-[16px] font-bold text-[var(--ink)] [overflow-wrap:anywhere]">{label}</span>{sub && <span className="block truncate text-[12px] text-[var(--muted)]">{sub}</span>}</span>
      {!!badge && badge > 0 && <span className="shrink-0 text-[13px] font-bold text-[var(--muted)]">{badge}</span>}
      {dot && <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--coral)]" />}
      <ChevronRight size={18} className="shrink-0 text-[var(--muted)]" />
    </button>
  );
  const hasActiveOrder = orders.some(o => o.value.status < 3);
  const inviteCard = (
    <div className="px-1 text-center">
      <p className="flex items-center justify-center gap-2 font-display text-[19px] font-bold text-[var(--ink)]"><Heart size={19} color="var(--muted)" /> Пригласить друзей</p>
      <p className="mt-2 text-[14px] leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">Приходи в Foodtrac, скидка 10% по коду CHESHIRE-FRIEND</p>
      <div className="mt-3 flex gap-2">
        <input ref={inviteCodeRef} readOnly value={INVITE_CODE} aria-label="Код приглашения" onFocus={e => e.target.select()} className={`${inputCls} min-w-0 flex-1 rounded-full px-4 py-3 text-center font-display text-[15px] font-bold tracking-widest text-[var(--ink)]`} />
        <button onClick={copyInviteCode} className={`shrink-0 rounded-full px-5 py-3 text-[14px] font-bold ${grayBtn}`}>Копировать</button>
      </div>
      <p className="mt-4 text-[14px] font-bold text-[var(--ink)]">{inviteCount >= 5 ? "Приглашено друзей: 5 / 5 — значок Друг трака получен" : `Приглашено друзей: ${inviteCount} / 5 — до значка Друг трака осталось ${5 - inviteCount}`}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--purple-soft)]" role="progressbar" aria-valuenow={Math.min(inviteCount, 5)} aria-valuemin={0} aria-valuemax={5} aria-label="Прогресс приглашений"><div className="h-full rounded-full bg-[var(--ink)] transition-all" style={{ width: `${Math.min(100, inviteCount / 5 * 100)}%` }} /></div>

    </div>
  );
  const menuFormatChooser = (
    <div>
      <p className="text-[13px] font-bold text-[var(--ink)]">Формат</p>
      <div className="mt-2 grid grid-cols-3 gap-2 rounded-full border border-[var(--line)] bg-[var(--input)] p-1" role="group" aria-label="Формат">
        {([["pdf", "PDF"], ["tv", "TV"], ["print", "Печать"]] as const).map(([id, label]) => <button key={id} onClick={() => setMenuFormat(id)} aria-pressed={menuFormat === id} className={`rounded-full px-2 py-2.5 text-[13px] font-bold ${menuFormat === id ? "text-white" : "text-[var(--muted)]"}`} style={menuFormat === id ? primaryStyle : undefined}>{label}</button>)}
      </div>
      <p className="mt-2 text-[12px] text-[var(--muted)]">Предпросмотр всегда показывает актуальные цены, наличие и новые блюда.</p>
    </div>
  );
  // Always-visible Minimalist toggle: sticky bar under the header on the main
  // screens (guest Menu, owner Now). In-flow, so it reserves its own space and
  // never covers the first content; sticky, so it never scrolls away.
  const showStickyMinimalist = role === "guest" ? view === "menu" : ownerView === "queue";
  const stickyMinimalistBar = showStickyMinimalist ? (
    <div data-safe-area-sticky-top data-minimalist-sticky className="sticky z-30 -mx-4 px-4 pb-2.5 pt-1" style={{ top: "var(--safe-area-inset-top)", background: "color-mix(in srgb, var(--page-2) 86%, transparent)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)" }}>
      <button type="button" role="switch" aria-checked={minimalist} onClick={() => toggleMinimalist(!minimalist)} disabled={themeBusy} aria-label="Минимализм" className="flex min-h-[48px] w-full items-center gap-3 rounded-full bg-[var(--purple-soft)] px-3.5 py-1.5 text-left disabled:opacity-60">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ink)]"><Sparkles size={18} /></span>
        <span className="min-w-0 flex-1 leading-tight"><span className="font-display text-[16px] font-black text-[var(--ink)]">Минимализм</span><span aria-hidden="true" className="text-[12px] font-semibold text-[var(--muted)]"> • </span><span className="text-[12px] font-semibold text-[var(--muted)]">Только главное</span></span>
        <span className="relative h-7 w-[52px] shrink-0 rounded-full transition-colors duration-300" style={{ background: minimalist ? theme.accent : "#E8DCCB" }}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ${minimalist ? "left-[27px]" : "left-1"}`} /></span>
      </button>
    </div>
  ) : null;
  const guestReviewsView = (
    <div>
      <div className="flex items-center justify-between"><h2 className="font-display text-[21px] font-bold text-[var(--ink)]">Отзывы гостей</h2><span className="flex items-center gap-1 text-[13px] font-bold text-[var(--muted)]"><Star size={14} fill="var(--ink)" color="var(--ink)" /> {avgRating.toFixed(1)} • {allReviews.length}</span></div>
      <div className="mt-2">{allReviews.map(r => (
        <article key={r.id} className="border-b border-[var(--line)] px-1 py-4">
          <div className="flex items-center gap-2"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--purple-soft)] font-display font-black text-[var(--lavender)]">{r.name.charAt(0)}</span><div className="min-w-0"><p className="font-bold text-[var(--ink)] [overflow-wrap:anywhere]">{r.name}</p><p className="text-[11px] text-[var(--muted)]">{r.createdLabel}</p></div><span className="ml-auto"><Stars value={r.rating} /></span></div>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{r.text}</p>
          {r.reply && <p className="mt-2 rounded-2xl bg-[var(--input)] border border-[var(--line)] p-3 text-[13px] text-[var(--ink)] [overflow-wrap:anywhere]"><b>Ответ трака:</b> {r.reply}</p>}
        </article>
      ))}</div>
    </div>
  );
  const ownerReviewsView = (
    <div>
      <div className="flex items-center justify-between"><h2 className="font-display text-[21px] font-bold text-[var(--ink)]">Отзывы</h2><span className="flex items-center gap-1 text-[13px] font-bold text-[var(--muted)]"><Star size={14} fill="var(--ink)" color="var(--ink)" /> {avgRating.toFixed(1)} • {allReviews.length} отзывов</span></div>
      <div className="mt-2">{allReviews.map(r => (
        <article key={r.id} className="border-b border-[var(--line)] px-1 py-4">
          <div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--purple-soft)] font-display font-black text-[var(--lavender)]">{r.name.charAt(0)}</span><div className="min-w-0"><p className="font-bold text-[var(--ink)] [overflow-wrap:anywhere]">{r.name}</p><p className="text-[11px] text-[var(--muted)]">{r.createdLabel}</p></div><span className="ml-auto"><Stars value={r.rating} /></span></div>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{r.text}</p>
          {r.reply && <p className="mt-2 rounded-2xl bg-[var(--input)] border border-[var(--line)] p-3 text-[13px] text-[var(--ink)] [overflow-wrap:anywhere]"><b>Ответ трака:</b> {r.reply}</p>}
          {!r.demo && !r.reply && (
            <div className="mt-3 flex gap-2"><input value={replyDrafts[r.id] || ""} onChange={e => setReplyDrafts(prev => ({ ...prev, [r.id]: e.target.value }))} placeholder="Ответить на отзыв…" className={`${inputCls} min-w-0 flex-1 rounded-full px-4 py-2.5 text-[13px]`} /><button disabled={replyBusy || !(replyDrafts[r.id] || "").trim()} onClick={() => saveReply(r.id)} className={`shrink-0 rounded-full px-4 py-2.5 text-[13px] font-bold ${primaryBtn}`} style={primaryStyle}>Ответить</button></div>
          )}
          {!r.demo && r.reply && (
            <div className="mt-3 flex gap-2"><input value={replyDrafts[r.id] || ""} onChange={e => setReplyDrafts(prev => ({ ...prev, [r.id]: e.target.value }))} placeholder="Изменить ответ…" className={`${inputCls} min-w-0 flex-1 rounded-full px-4 py-2.5 text-[13px]`} /><button disabled={replyBusy || !(replyDrafts[r.id] || "").trim()} onClick={() => saveReply(r.id)} className="shrink-0 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-[13px] font-bold text-[var(--muted)]">Обновить ответ</button></div>
          )}
        </article>
      ))}</div>
    </div>
  );
  const guestProfileView = (
    <div>
      <div className={`relative overflow-hidden rounded-[24px] ${card}`}>
        <img src={heroUrl} alt="Фудтрак Cheshire Kitchen" className="h-[150px] w-full rounded-[20px] object-cover" />
        <div className="px-4 pb-2 text-center">
          <span className="mx-auto -mt-9 flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-[var(--page)] bg-[var(--ink)] text-[var(--page)]"><Cat size={38} /></span>
          <p className="mt-2 font-display text-[20px] font-bold text-[var(--ink)]">Гость</p>
          <p className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px] font-bold text-[var(--ink)]">
            <span className="flex items-center gap-1"><Award size={15} className="text-[var(--muted)]" /> Баллы: <b className="font-display text-[15px]">{badgePoints}</b></span>
            <span className="flex items-center gap-0.5" aria-label={`Ранг: ${rankStars} звезды`}><span className="mr-1 text-[12px] text-[var(--muted)]">Ранг</span>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={14} fill={n <= rankStars ? "var(--ink)" : "none"} color={n <= rankStars ? "var(--ink)" : "var(--line)"} />)}</span>
            <button onClick={() => setView("badges")} className="rounded-full bg-[var(--purple-soft)] px-2.5 py-1 text-[12px] font-bold text-[var(--muted)]">{unlockedBadges.length} / {badgeDefs.length} значков</button>
          </p>
        </div>
      </div>
      <div className="relative mt-6 w-full border-b border-[var(--line)]">
        <button onClick={() => setView("menu")} className="w-full px-1 py-4 pr-14 text-left">
          <div className="flex items-start justify-between gap-3"><div><p className="flex items-center gap-2 font-display text-[19px] font-black text-[var(--ink)] [overflow-wrap:anywhere]"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: truckDesign.body }}><TruckLogo logo={truckDesign.logo} size={18} /></span>{truckDesign.name}</p><p className="mt-1 text-[13px] text-[var(--muted)] [overflow-wrap:anywhere]">{truckDesign.slogan}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] font-semibold text-[var(--muted)]"><span className="rounded-full bg-[var(--purple-soft)] px-2 py-1 text-[var(--lavender)] border border-[var(--line)]">{isOpen ? "Открыто" : "Закрыто"}</span><span>{avgRating.toFixed(1)} ★</span><span>• 10–15 мин</span></p><p className="mt-2 flex items-center gap-1 text-[13px] text-[var(--muted)]"><MapPin size={14} /> Улица вкусов, 12 • Самовывоз</p></div><ChevronRight className="mt-1 shrink-0 text-[var(--muted)]" /></div>
        </button>
        <div className="absolute right-1 top-3">{heartBtn("truck", "truck", truckDesign.name)}</div>
      </div>
      <div className="mt-6">
        {listRow(<ReceiptText size={21} />, "Заказы", () => setView("orders"), undefined, orders.length)}
        {listRow(<Heart size={21} />, "Избранное", () => { setCategory("Избранное"); setView("menu"); }, undefined, favoriteDishes.length)}
        {listRow(<Award size={21} />, "Значки и приглашения", () => setView("badges"), `${unlockedBadges.length} / ${badgeDefs.length} значков • Приглашено друзей: ${Math.min(inviteCount, 5)} / 5`)}
        {listRow(<MessageCircle size={21} />, "Чат", () => setView("chat"), undefined, undefined, hasActiveOrder)}
        {listRow(<Palette size={21} />, "Оформление", () => setShowTheme(true), "Тема и язык")}
      </div>
    </div>
  );
  const goOwnerSection = (next: typeof ownerView, anchor?: string) => {
    setOwnerView(next);
    if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" }), 90);
  };
  const ownerTruckView = (
    <div>
      {listRow(<Store size={21} />, "Меню блюд", () => goOwnerSection("menu"))}
      {listRow(<MapPin size={21} />, "Локация на карте", () => goOwnerSection("dashboard", "owner-location"))}
      {listRow(<Sparkles size={21} />, "Промо", () => goOwnerSection("dashboard", "owner-promo"))}
      {listRow(<Eye size={21} />, "Меню для печати / экрана", () => setMenuSheet(true))}
      {listRow(<ChefHat size={21} />, "Студия дизайна", () => goOwnerSection("studio"))}
      {listRow(<Palette size={21} />, "Оформление", () => setShowTheme(true), "Тема и язык")}
      {listRow(<LayoutDashboard size={21} />, "Статистика", () => goOwnerSection("dashboard"))}
    </div>
  );
  const ownerPeopleView = (
    <div>
      <div className={`flex items-center gap-3 rounded-[22px] p-4 ${card}`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white" style={primaryStyle}><Users size={24} /></span>
        <p className="min-w-0 flex-1 font-display text-[18px] font-black text-[var(--ink)] [overflow-wrap:anywhere]">{truckDesign.name}</p>
        {bellBtn}
      </div>
      <div className="mt-6">
        {listRow(<MessageCircle size={21} />, "Чат", () => goOwnerSection("chat"))}
        {listRow(<Star size={21} />, "Отзывы", () => goOwnerSection("reviews"), `${avgRating.toFixed(1)} ★ • ${allReviews.length}`)}
        {listRow(<Bell size={21} />, "Уведомления", () => setShowNotifications(true), undefined, unreadCount)}
      </div>
    </div>
  );

  return (
    <div ref={rootRef} data-safe-area-inset-root style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)", minHeight: "100dvh", background: "var(--page)", ...themeVars }}>
      <div className="mx-auto flex h-[calc(100dvh-var(--safe-area-inset-top))] w-full max-w-[430px] flex-col bg-[var(--page-2)] shadow-[0_0_50px_rgba(180,120,60,0.15)] transition-all duration-300">
        <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-1">
        <header className="-mx-4 px-4 pb-2 pt-3">
          <div className="flex rounded-full bg-[var(--purple-soft)] p-1" role="tablist" aria-label="Выбор роли">
            <button role="tab" aria-selected={role === "guest"} onClick={() => { setRole("guest"); setView("menu"); }} className={`flex-1 rounded-full py-2.5 text-[14px] font-black ${role === "guest" ? "text-white" : "text-[var(--muted)]"}`} style={role === "guest" ? primaryStyle : undefined}>Гость</button>
            <button role="tab" aria-selected={role === "owner"} onClick={() => { setRole("owner"); setOwnerView("queue"); }} className={`flex-1 rounded-full py-2.5 text-[14px] font-black ${role === "owner" ? "text-white" : "text-[var(--muted)]"}`} style={role === "owner" ? primaryStyle : undefined}>Владелец</button>
          </div>
          {role === "owner" ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] font-display text-lg font-black text-[var(--page)]">F</span><span className="font-display text-[19px] font-bold tracking-tight text-[var(--ink)] [overflow-wrap:anywhere]">Cheshire Kitchen</span></div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button onClick={toggleOpen} disabled={ownerBusy} className="flex shrink-0 items-center gap-2 rounded-full bg-[var(--purple-soft)] px-3 py-2" aria-label={isOpen ? "Закрыть трак" : "Открыть трак"} aria-pressed={isOpen}>
                <span className={`relative h-6 w-11 rounded-full transition-colors ${isOpen ? "bg-[var(--coral)]" : "bg-[#E8DCCB]"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${isOpen ? "left-[22px]" : "left-0.5"}`} /></span>
                <span className={`text-[13px] font-black ${isOpen ? "text-[var(--coral)]" : "text-[var(--muted)]"}`}>{isOpen ? "Открыто" : "Закрыто"}</span>
              </button></div>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ink)] font-display text-lg font-black text-[var(--page)]">F</span><span className="font-display text-[20px] font-bold tracking-tight text-[var(--ink)]">Foodtrac</span></div>
              <div className="flex shrink-0 items-center gap-2">{bellBtn}<button onClick={() => setView("profile")} aria-label="Моё" aria-pressed={view === "profile"} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--page)]"><Cat size={23} /></button></div>
            </div>
          )}
          <h1 className="mt-3 font-display text-[28px] font-black leading-[1.1] text-[var(--ink)]">{title}</h1>
          {loadError && <p className="mt-2 rounded-xl border border-[var(--line)] bg-[var(--purple-soft)] px-3 py-2 text-[13px] font-semibold text-[var(--lavender)]">{loadError}</p>}
          {ownerMsg && role === "owner" && <p className="mt-2 rounded-xl border border-[var(--line)] bg-[var(--purple-soft)] px-3 py-2 text-[13px] font-semibold text-[var(--lavender)]">{ownerMsg}</p>}
        </header>

        {stickyMinimalistBar}

          {role === "owner" ? (
            <div>
              {ownerView === "truck" && ownerTruckView}
              {ownerView === "people" && ownerPeopleView}
              {ownerView === "reviews" && ownerReviewsView}
              {ownerView === "dashboard" && (
                <div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className={`rounded-[22px] p-4 ${card}`}><p className="text-[12px] font-bold text-[var(--muted)]">Сегодня заказов</p><p className="mt-1 font-display text-[30px] font-black leading-none text-[var(--ink)]">{stats.count}</p></div>
                    <div className={`rounded-[22px] p-4 ${card}`}><p className="text-[12px] font-bold text-[var(--muted)]">Выручка сегодня</p><p className="mt-1 font-display text-[30px] font-black leading-none text-[var(--coral)]">{stats.revenue} ₽</p></div>
                    <div className={`rounded-[22px] p-4 ${card}`}><p className="text-[12px] font-bold text-[var(--muted)]">Средний чек</p><p className="mt-1 font-display text-[30px] font-black leading-none text-[var(--ink)]">{stats.avg} ₽</p></div>
                    <div className={`rounded-[22px] p-4 ${card}`}><p className="text-[12px] font-bold text-[var(--muted)]">В очереди</p><p className="mt-1 font-display text-[30px] font-black leading-none text-[var(--lavender)]">{stats.queue}</p></div>
                  </div>
                  <button onClick={() => setShowTheme(true)} className="mt-8 flex w-full items-center justify-between gap-3 border-b border-[var(--line)] px-1 py-4 text-left"><span className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--purple-soft)] text-[var(--ink)]"><Palette size={22} /></span><span><span className="block font-display text-[17px] font-bold text-[var(--ink)]">Оформление</span><span className="block text-[13px] text-[var(--muted)]">Светлая или тёмная • акцент и язык</span></span></span><ChevronRight className="shrink-0 text-[var(--muted)]" /></button>
                  <div className="mt-8 px-1"><div className="flex items-center justify-between gap-2"><div><p className="font-display text-[18px] font-black text-[var(--ink)]">Трак сейчас: {isOpen ? "открыт" : "закрыт"}</p><p className="mt-1 text-[13px] text-[var(--muted)]">{isOpen ? "Гости видят меню и могут заказывать." : "Гости видят баннер «Сейчас закрыто», добавление в корзину недоступно."}</p></div><button onClick={toggleOpen} disabled={ownerBusy} className={`shrink-0 rounded-full px-4 py-3 text-[13px] font-bold ${primaryBtn}`} style={primaryStyle}>{isOpen ? "Закрыть" : "Открыть"}</button></div></div>
                  <div id="owner-location" className={`mt-4 rounded-[22px] p-4 text-center ${card}`}>
                    <p className="flex items-center justify-center gap-2 font-display text-[18px] font-black text-[var(--ink)]"><MapPin size={19} className="text-[var(--coral)]" /> Моё местоположение</p>
                    <p className="mt-2 text-[14px] font-bold text-[var(--ink)] [overflow-wrap:anywhere]">{TRUCKS[0].name} • {TRUCKS[0].area}</p>
                    <p className="mt-1 text-[13px] text-[var(--muted)] [overflow-wrap:anywhere]">{TRUCKS[0].address}</p>
                    {locationUpdated && <p className="mt-1 text-[12px] text-[var(--muted)]">Обновлено: {locationUpdated}</p>}
                    <button onClick={toggleMapVisible} disabled={locationBusy} aria-pressed={mapVisible} aria-label="Показывать на карте" className="mx-auto mt-3 flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2">
                      <span className="relative h-6 w-11 rounded-full" style={{ background: mapVisible ? theme.accent : "#E8DCCB" }}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${mapVisible ? "left-[22px]" : "left-0.5"}`} /></span>
                      <span className="text-[13px] font-bold text-[var(--ink)]">Показывать на карте</span>
                    </button>
                    <p className="mt-2 text-[12px] text-[var(--muted)]">{mapVisible ? "Гости видят Cheshire Kitchen на карте и в списке траков." : "Cheshire Kitchen скрыт: гости не видят его на карте и в списке траков."}</p>
                    <button disabled={locationBusy} onClick={refreshLocation} className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-bold ${grayBtn}`}><Navigation size={17} /> {locationBusy ? "Сохраняем…" : "Обновить локацию"}</button>
                  </div>
                  <div id="owner-promo" className={`mt-4 rounded-[22px] p-4 ${card}`}>
                    <div className="flex items-center justify-between gap-2"><h2 className="font-display text-[18px] font-black text-[var(--ink)]">Промо</h2><button onClick={() => setShowPromoForm(v => !v)} className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-[13px] font-bold ${grayBtn}`}><Plus size={15} /> Создать промо</button></div>
                    {showPromoForm && (
                      <div className="mt-3 rounded-[18px] border border-[var(--line)] bg-[var(--input)] p-3">
                        <div className="space-y-3">
                          <label className="block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Код</span><input value={newPromoCode} onChange={e => setNewPromoCode(e.target.value.toUpperCase())} placeholder="Например: SUMMER20" className={`${inputCls} rounded-2xl px-4 py-3 font-bold uppercase`} /></label>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Скидка, %</span><input value={newPromoDiscount} onChange={e => setNewPromoDiscount(e.target.value)} inputMode="numeric" placeholder="20" className={`${inputCls} rounded-2xl px-4 py-3`} /></label>
                            <label className="block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Мин. заказ, ₽</span><input value={newPromoMin} onChange={e => setNewPromoMin(e.target.value)} inputMode="numeric" placeholder="0" className={`${inputCls} rounded-2xl px-4 py-3`} /></label>
                          </div>
                          <label className="flex items-center gap-2 text-[14px] font-bold text-[var(--ink)]"><input type="checkbox" checked={newPromoActive} onChange={e => setNewPromoActive(e.target.checked)} className="h-5 w-5" style={{ accentColor: theme.accent }} /> Активный</label>
                        </div>
                        {promoFormError && <p className="mt-3 rounded-xl border border-[var(--coral)]/50 bg-[var(--surface)] px-3 py-2 text-[13px] font-bold text-[var(--coral)]">{promoFormError}</p>}
                        <div className="mt-3 flex gap-2"><button disabled={promoBusy} onClick={createPromo} className={`flex-1 rounded-full py-3.5 font-bold ${grayBtn}`}>{promoBusy ? "Сохраняем…" : "Создать промо"}</button><button onClick={() => setShowPromoForm(false)} className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 py-3.5 font-bold text-[var(--muted)]">Отмена</button></div>
                      </div>
                    )}
                    <div className="mt-3 space-y-2">{effectivePromos.length === 0 ? <p className="text-center text-[13px] text-[var(--muted)]">Промокодов пока нет</p> : effectivePromos.map(p => (
                      <div key={p.code} className="rounded-[18px] border border-[var(--line)] bg-[var(--input)] p-3">
                        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-display text-[16px] font-black tracking-wide text-[var(--ink)] [overflow-wrap:anywhere]">{p.code} <span className="text-[var(--coral)]">−{p.discount}%</span></p><p className="mt-0.5 text-[12px] text-[var(--muted)]">{p.minOrder > 0 ? `от ${p.minOrder} ₽ • ` : "без минимальной суммы • "}Использований: {promoUsage(p.code)}</p></div><span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-bold border ${p.active ? "bg-[var(--purple-soft)] text-[var(--lavender)] border-[var(--line)]" : "bg-[var(--surface)] text-[var(--muted)] border-[var(--line)]"}`}>{p.active ? "Активен" : "Выключен"}</span></div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <button disabled={promoBusy} onClick={() => savePromo(p, { active: !p.active })} aria-pressed={p.active} aria-label={`${p.active ? "Деактивировать" : "Активировать"} промокод ${p.code}`} className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2"><span className="relative h-6 w-11 rounded-full" style={{ background: p.active ? theme.accent : "#E8DCCB" }}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${p.active ? "left-[22px]" : "left-0.5"}`} /></span><span className="text-[12px] font-bold text-[var(--ink)]">{p.active ? "Активный" : "Неактивный"}</span></button>
                          {p.active && <button disabled={promoBusy} onClick={() => savePromo(p, { active: false })} className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-[12px] font-bold text-[var(--muted)]">Деактивировать</button>}
                          <button disabled={promoBusy} onClick={() => deletePromo(p)} aria-label={`Удалить промокод ${p.code}`} className="flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-[12px] font-bold text-[var(--coral)]"><Trash2 size={14} /> Удалить</button>
                        </div>
                      </div>
                    ))}</div>
                  </div>
                  <div className={`mt-4 rounded-[22px] p-4 ${card}`}><div className="flex items-center justify-between"><h2 className="font-display text-[18px] font-black text-[var(--ink)]">Топ гостей по значкам</h2><span className="flex items-center gap-1 text-[12px] font-bold text-[var(--lavender)]"><Award size={14} /> по заказам</span></div>{topGuests.length === 0 ? <p className="mt-2 text-[13px] text-[var(--muted)]">Пока нет заказов — топ появится после первого заказа.</p> : <div className="mt-3 space-y-2">{topGuests.map((g, i) => <div key={g.name} className="flex items-center gap-3 rounded-2xl bg-[var(--input)] border border-[var(--line)] px-3 py-2.5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--purple-soft)] font-display font-black text-[var(--lavender)]">{i + 1}</span><p className="min-w-0 flex-1 font-bold text-[var(--ink)] [overflow-wrap:anywhere]">{g.name}</p><p className="shrink-0 text-[12px] font-bold text-[var(--muted)]">{g.orders} заказов • {g.picked} выдано</p></div>)}</div>}</div>
                  <div className="mt-4 flex items-center justify-between"><h2 className="font-display text-[19px] font-black text-[var(--ink)]">Последние заказы</h2><button onClick={() => setOwnerView("queue")} className="text-[13px] font-bold text-[var(--coral)]">Вся очередь →</button></div>
                  {orders.length === 0 ? <p className="mt-3 rounded-[20px] border border-dashed border-[var(--line)] bg-white p-4 text-center text-[14px] text-[var(--muted)]">Нет заказов в очереди</p> : (
                    <div className="mt-3 space-y-3">{[...orders].reverse().slice(0, 3).map(o => (
                      <article key={o.id} className={`rounded-[20px] p-4 ${card}`}><div className="flex items-start justify-between gap-2"><div><p className="font-display text-[17px] font-black text-[var(--ink)]">{o.value.number} • <span className="[overflow-wrap:anywhere]">{o.value.name}</span></p><p className="text-[12px] text-[var(--muted)]">{o.value.createdLabel} • Код {o.value.code}</p></div><span className="shrink-0 rounded-full bg-[var(--purple-soft)] px-2 py-1 text-[11px] font-bold text-[var(--lavender)] border border-[var(--line)]">{STATUSES[o.value.status]}</span></div><p className="mt-2 text-[13px] text-[var(--muted)] [overflow-wrap:anywhere]">{o.value.items.map(i => `${i.qty} × ${i.name}`).join(", ")}</p><div className="mt-2 flex items-center justify-between"><b className={priceCls}>{o.value.total} ₽</b>{o.value.status < 3 && <button disabled={busy} onClick={() => advanceOrder(o)} className="rounded-full border border-[var(--coral)] bg-white px-3 py-2 text-[12px] font-bold text-[var(--coral)]">→ {STATUSES[o.value.status + 1]}</button>}</div></article>
                    ))}</div>
                  )}
                  <button onClick={() => { setOwnerView("menu"); setShowAddDish(true); }} className={`mt-8 flex w-full items-center justify-center gap-2 rounded-full py-4 font-display text-[16px] font-bold ${grayBtn}`}><Plus size={18} /> Добавить блюдо</button>
                </div>
              )}
              {ownerView === "studio" && (
                <div>
                  <div className={`overflow-hidden rounded-[24px] ${card}`}>
                    <div className="flex justify-center gap-1 px-4 pt-4" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map(i => <span key={i} className="h-3 w-8 rounded-t-md" style={{ background: i % 2 === 0 ? truckDraft.awning : "#FFFFFF", border: "1px solid var(--line)" }} />)}</div>
                    <div className="mx-4 mb-2 rounded-b-[18px] rounded-t-sm p-4 text-center text-white" style={{ background: truckDraft.body }}>
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/20"><TruckLogo logo={truckDraft.logo} size={36} /></div>
                      <p className="mt-2 font-display text-[22px] font-black leading-tight [overflow-wrap:anywhere]">{truckDraft.name.trim() || DEFAULT_TRUCK.name}</p>
                      <p className="mt-1 text-[13px] leading-snug text-white/90 [overflow-wrap:anywhere]">{truckDraft.slogan.trim() || DEFAULT_TRUCK.slogan}</p>
                      <div className="mt-3 flex justify-center gap-6"><span className="h-6 w-6 rounded-full bg-[#2B1A12] ring-4 ring-white/30" /><span className="h-6 w-6 rounded-full bg-[#2B1A12] ring-4 ring-white/30" /></div>
                    </div>
                    <p className="px-4 pb-3 text-center text-[12px] font-bold text-[var(--muted)]">Предпросмотр обновляется сразу при изменении настроек</p>
                  </div>

                  <div className={`mt-4 rounded-[22px] p-4 ${card}`}>
                    <p className="font-display text-[17px] font-black text-[var(--ink)]">Цвет кузова</p>
                    <div className="mt-3 flex flex-wrap gap-2">{TRUCK_BODY_COLORS.map(c => <button key={c.id} onClick={() => setTruckDraft(prev => ({ ...prev, body: c.id }))} aria-label={c.label} aria-pressed={truckDraft.body === c.id} title={c.label} className={`h-11 w-11 rounded-full border-4 ${truckDraft.body === c.id ? "border-[var(--ink)]" : "border-white shadow"}`} style={{ background: c.id }} />)}</div>
                    <p className="mt-1 text-[12px] font-bold text-[var(--muted)]">{TRUCK_BODY_COLORS.find(c => c.id === truckDraft.body)?.label}</p>
                    <p className="mt-4 font-display text-[17px] font-black text-[var(--ink)]">Цвет навеса</p>
                    <div className="mt-3 flex flex-wrap gap-2">{TRUCK_AWNING_COLORS.map(c => <button key={c.id} onClick={() => setTruckDraft(prev => ({ ...prev, awning: c.id }))} aria-label={c.label} aria-pressed={truckDraft.awning === c.id} title={c.label} className={`h-11 w-11 rounded-full border-4 ${truckDraft.awning === c.id ? "border-[var(--ink)]" : "border-white shadow"}`} style={{ background: c.id }} />)}</div>
                    <p className="mt-1 text-[12px] font-bold text-[var(--muted)]">{TRUCK_AWNING_COLORS.find(c => c.id === truckDraft.awning)?.label}</p>
                    <p className="mt-4 font-display text-[17px] font-black text-[var(--ink)]">Стиль логотипа</p>
                    <div className="mt-3 grid grid-cols-4 gap-2">{TRUCK_LOGOS.map(l => <button key={l.id} onClick={() => setTruckDraft(prev => ({ ...prev, logo: l.id }))} aria-pressed={truckDraft.logo === l.id} className={`flex flex-col items-center gap-1 rounded-2xl border px-2 py-3 ${truckDraft.logo === l.id ? "border-[var(--coral)] bg-[var(--purple-soft)] text-[var(--coral)]" : "border-[var(--line)] bg-white text-[var(--muted)]"}`}><TruckLogo logo={l.id} size={26} color={truckDraft.logo === l.id ? "#E63946" : "#8A7A6E"} /><span className="text-[12px] font-bold">{l.label}</span></button>)}</div>
                    <label className="mt-4 block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Название трака</span><input value={truckDraft.name} onChange={e => setTruckDraft(prev => ({ ...prev, name: e.target.value }))} placeholder="Cheshire Kitchen" className={`${inputCls} rounded-2xl px-4 py-3`} /></label>
                    <label className="mt-3 block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Слоган</span><textarea value={truckDraft.slogan} onChange={e => setTruckDraft(prev => ({ ...prev, slogan: e.target.value }))} placeholder="Короткий слоган трака" rows={2} className={`${inputCls} resize-none rounded-2xl px-4 py-3 [overflow-wrap:anywhere]`} /></label>
                    <button disabled={designBusy} onClick={saveTruckDesign} className={`mt-4 w-full rounded-full py-4 font-display text-[16px] font-bold ${grayBtn}`}>{designBusy ? "Сохраняем…" : "Сохранить дизайн"}</button>
                    <p className="mt-2 text-center text-[12px] text-[var(--muted)]">Сохранённый дизайн появится на карточке трака у гостей.</p>
                  </div>

                  <h2 className="mt-5 font-display text-[19px] font-black text-[var(--ink)]">Галерея скинов</h2>
                  <div className="mt-3 space-y-3">{TRUCK_PRESETS.map(p => (
                    <button key={p.id} onClick={() => setTruckDraft({ ...p.design, name: truckDraft.name })} className={`w-full rounded-[20px] p-4 text-left ${card}`}>
                      <div className="flex items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white" style={{ background: p.design.body }}><TruckLogo logo={p.design.logo} size={22} /></span><div className="min-w-0"><p className="font-display text-[16px] font-black text-[var(--ink)]">{p.label}</p><p className="text-[13px] text-[var(--muted)] [overflow-wrap:anywhere]">{p.desc}</p></div><span className="ml-auto shrink-0 text-[13px] font-bold text-[var(--coral)]">Применить</span></div>
                    </button>
                  ))}</div>

                  <button onClick={() => setMenuSheet(true)} className={`mt-8 flex w-full items-center justify-center gap-2 rounded-full px-3 py-4 font-display text-[15px] font-bold ${grayBtn}`}><Eye size={18} /> Меню для печати / экрана</button>
                </div>
              )}
              {ownerView === "queue" && (
                <div>
                  <div className="flex flex-wrap gap-2">{QUEUE_FILTERS.map(f => <button key={f} onClick={() => setQueueFilter(f)} aria-pressed={queueFilter === f} className={`min-h-[40px] rounded-full px-4 py-2 text-[13px] font-bold ${queueFilter === f ? "text-white" : "bg-[var(--purple-soft)] text-[var(--muted)]"}`} style={queueFilter === f ? primaryStyle : undefined}>{f}</button>)}</div>
                  {queueFiltered.length === 0 ? <CatEmpty phrase="Заказов пока нет. Кот уже разогрел сковороду" /> : (
                    <div className="mt-2">{queueFiltered.map(o => (
                      <article key={o.id} className="border-b border-[var(--line)] px-1 py-5">
                        <div className="flex items-start justify-between gap-3"><div><p className="font-display text-[20px] font-black text-[var(--ink)]">{o.value.number}</p><p className="text-[13px] font-bold text-[var(--ink)] [overflow-wrap:anywhere]">{o.value.name}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)]"><span className="flex items-center gap-1"><Clock size={12} /> {o.value.createdLabel}</span><span>• {o.value.pickup}</span></p></div><span className="shrink-0 rounded-full bg-[var(--purple-soft)] px-3 py-1.5 text-[12px] font-bold text-[var(--lavender)] border border-[var(--line)]">{STATUSES[o.value.status]}</span></div>
                        <div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-2xl bg-[var(--input)] border border-[var(--line)] p-3 text-center"><p className="text-[11px] font-bold text-[var(--muted)]">Код получения</p><p className="font-display text-[22px] font-black tracking-[0.2em] text-[var(--coral)]">{o.value.code}</p></div><div className="rounded-2xl bg-[var(--input)] border border-[var(--line)] p-3 text-center"><p className="text-[11px] font-bold text-[var(--muted)]">Итого</p><p className={`mt-1 font-display text-[20px] font-black ${priceCls}`}>{o.value.total} ₽</p></div></div>
                        <div className="mt-3 rounded-2xl bg-[var(--input)] border border-[var(--line)] p-3 text-[13px] text-[var(--muted)]">{o.value.items.map((it, idx) => <div key={idx} className="flex justify-between gap-2 py-1"><span className="[overflow-wrap:anywhere]">{it.qty} × {it.name}</span><b className="shrink-0 text-[var(--ink)]">{it.price * it.qty} ₽</b></div>)}</div>
                        <p className="mt-3 text-[13px] text-[var(--muted)]">Телефон: <b className="text-[var(--ink)] [overflow-wrap:anywhere]">{o.value.phone}</b> • Оплата: {o.value.payment}</p>
                        <button onClick={() => setChatOrder(o)} className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full py-3 font-bold ${grayBtn}`}><MessageCircle size={17} /> Чат {chatForOrder(o.id).length > 0 ? `• ${chatForOrder(o.id).length} сообщ.` : ""}</button>
                        {o.value.status < 3 ? <button disabled={busy} onClick={() => advanceOrder(o)} className={`mt-2 w-full rounded-full font-bold ${primaryBtn} ${minimalist ? "py-5 font-display text-[17px] font-black" : "py-3.5"}`} style={primaryStyle}>{STATUSES[o.value.status]} → {STATUSES[o.value.status + 1]}</button> : <p className="mt-3 rounded-full bg-[var(--purple-soft)] border border-[var(--line)] py-3 text-center text-[13px] font-bold text-[var(--lavender)]">Заказ выдан</p>}
                      </article>
                    ))}</div>
                  )}
                </div>
              )}
              {ownerView === "chat" && chatListView}
              {ownerView === "menu" && (
                <div>
                  <button onClick={() => setShowAddDish(v => !v)} className={`flex w-full items-center justify-center gap-2 rounded-full py-4 font-display text-[16px] font-black ${primaryBtn}`} style={primaryStyle}><Plus size={18} /> Добавить блюдо</button>
                  {showAddDish && (
                    <div className={`mt-3 rounded-[22px] p-4 ${card}`}>
                      <p className="font-display text-[18px] font-black text-[var(--ink)]">Новое блюдо</p>
                      <div className="mt-3 space-y-3">
                        <label className="block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Название</span><input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Например: Бургер с халапеньо" className={`${inputCls} rounded-2xl px-4 py-3`} /></label>
                        <label className="block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Категория</span><select value={newCategory} onChange={e => setNewCategory(e.target.value)} className={`${inputCls} rounded-2xl px-4 py-3`}>{CATEGORIES.filter(c => c !== "Все").map(c => <option key={c} value={c}>{c}</option>)}</select></label>
                        <label className="block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Цена, ₽</span><input value={newPrice} onChange={e => setNewPrice(e.target.value)} inputMode="numeric" placeholder="350" className={`${inputCls} rounded-2xl px-4 py-3`} /></label>
                        <label className="block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Описание</span><textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="Короткое описание блюда" rows={2} className={`${inputCls} resize-none rounded-2xl px-4 py-3 [overflow-wrap:anywhere]`} /></label>
                      </div>
                      {newDishError && <p className="mt-3 rounded-xl border border-[var(--coral)]/50 bg-white px-3 py-2 text-[13px] font-bold text-[var(--coral)]">{newDishError}</p>}
                      <div className="mt-3 flex gap-2"><button disabled={ownerBusy} onClick={createDish} className={`flex-1 rounded-full py-3.5 font-bold ${primaryBtn}`} style={primaryStyle}>Сохранить блюдо</button><button onClick={() => setShowAddDish(false)} className="rounded-full border border-[var(--line)] bg-white px-5 py-3.5 font-bold text-[var(--muted)]">Отмена</button></div>
                    </div>
                  )}
                  {CATEGORIES.filter(c => c !== "Все").map(cat => {
                    const items = effectiveDishes.filter(d => d.category === cat);
                    if (items.length === 0) return null;
                    return (
                      <div key={cat} className="mt-8"><h2 className="font-display text-[21px] font-bold text-[var(--ink)]">{cat}</h2><div className="mt-2">{items.map(d => (
                        <article key={d.id} className="border-b border-[var(--line)] px-1 py-4">
                          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-display text-[16px] font-black leading-tight text-[var(--ink)] [overflow-wrap:anywhere]">{d.name}</p><p className="mt-1 text-[12px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">{d.desc}</p></div><button onClick={() => setConfirmDelete(d)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-white text-[var(--coral)]" aria-label={`Удалить ${d.name}`}><Trash2 size={17} /></button></div>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <label className="flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--input)] px-3 py-2"><span className="text-[12px] font-bold text-[var(--muted)]">₽</span><input aria-label={`Цена: ${d.name}`} value={priceDrafts[d.id] ?? String(d.price)} onChange={e => setPriceDrafts(prev => ({ ...prev, [d.id]: e.target.value }))} onBlur={() => commitPrice(d)} onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} inputMode="numeric" className="w-[76px] bg-transparent text-[15px] font-black text-[var(--ink)] outline-none" /></label>
                            <button onClick={() => saveMenuPatch(d, { available: d.available === false })} disabled={ownerBusy} className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-white px-3 py-2" aria-label={`Наличие: ${d.name}`} aria-pressed={d.available !== false}><span className={`relative h-6 w-11 rounded-full ${d.available !== false ? "bg-[var(--coral)]" : "bg-[#E8DCCB]"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${d.available !== false ? "left-[22px]" : "left-0.5"}`} /></span><span className="text-[12px] font-bold text-[var(--ink)]">{d.available !== false ? "В наличии" : "Нет в наличии"}</span></button>
                          </div>
                        </article>
                      ))}</div></div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {view === "profile" && guestProfileView}
              {view === "reviews" && guestReviewsView}



              {view === "map" && (
                <div>
                  <p className="text-[13px] text-[var(--muted)]">Фудтраки рядом в Лос-Анджелесе. Нажмите на трак, чтобы посмотреть детали.</p>
                  <label className="mt-4 flex items-center gap-2 rounded-full bg-[var(--input)] px-4 py-3"><Search size={18} className="shrink-0 text-[var(--muted)]" /><input value={mapSearch} onChange={e => setMapSearch(e.target.value)} placeholder="Найти трак или кухню…" className="w-full bg-transparent text-[15px] text-[var(--ink)] outline-none" /></label>
                  <div className="mt-4 flex flex-wrap gap-2">{MAP_FILTERS.map(f => <button key={f} onClick={() => setMapFilter(f)} aria-pressed={mapFilter === f} className={`min-h-[40px] rounded-full px-4 py-2 text-[13px] font-bold ${mapFilter === f ? "text-white" : "bg-[var(--purple-soft)] text-[var(--muted)]"}`} style={mapFilter === f ? primaryStyle : undefined}>{f === "Рядом" ? "Рядом (<2 км)" : f}</button>)}</div>
                  <div className="mt-6">
                    <TruckMap key={`${visibleTrucks.map(t => t.id).join("|")}-${theme.mode === "light" ? "light" : "dark"}`} trucks={visibleTrucks} selectedId={selectedTruck?.id || null} onSelect={setSelectedTruck} dark={theme.mode !== "light"} />
                  </div>
                </div>
              )}

              {view === "badges" && (
                <div>
                  <div className="py-2 text-center"><p className="flex items-center justify-center gap-1"><span className="flex">{[1, 2, 3, 4, 5].map(n => <Star key={n} size={22} fill={n <= rankStars ? "var(--ink)" : "none"} color={n <= rankStars ? "var(--ink)" : "var(--line)"} />)}</span></p><p className="mt-2 font-display text-[20px] font-bold text-[var(--ink)]">{badgePoints} баллов</p><p className="text-[13px] text-[var(--muted)]">Получено значков: {unlockedBadges.length} из {badgeDefs.length} • Заказов: {orders.length}</p></div>
                  <div className="mt-8">{inviteCard}</div>
                  <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8">{badgeDefs.map(b => (
                    <article key={b.id} className={`text-center ${b.unlocked ? "" : "opacity-60"}`}>
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--purple-soft)]">{badgeIcon(b.icon)}</div>
                      <p className="mt-2 font-display text-[15px] font-bold leading-tight text-[var(--ink)] [overflow-wrap:anywhere]">{b.name}</p>
                      <p className="mt-1 text-[12px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">{b.desc}</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--purple-soft)]"><div className="h-full rounded-full bg-[var(--ink)]" style={{ width: `${Math.round((b.current / b.target) * 100)}%` }} /></div>
                      <p className="mt-1.5 text-[12px] font-bold text-[var(--muted)]">{b.unlocked ? "Получен" : `${b.current}/${b.target}`}</p>
                      {!b.unlocked && <p className="mt-0.5 flex items-center justify-center gap-1 text-[11px] font-bold text-[var(--muted)]"><BadgeCheck size={12} /> Закрыт</p>}
                    </article>
                  ))}</div>
                  <button onClick={() => setView("menu")} className={`mt-4 w-full rounded-full py-4 font-display text-[16px] font-black ${primaryBtn}`} style={primaryStyle}>Собрать ещё значки в меню</button>
                </div>
              )}

              {view === "menu" && (
                <div>
                  {!isOpen && <p className="mb-3 text-center font-display text-[16px] font-bold text-[var(--muted)]">Сейчас закрыто</p>}
                  <label className="flex items-center gap-2 rounded-full bg-[var(--input)] px-4 py-3"><Search size={18} className="shrink-0 text-[var(--muted)]" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Найти блюдо…" className="w-full bg-transparent text-[15px] text-[var(--ink)] outline-none" /></label>
                  <div className="mt-4 flex flex-wrap gap-2">{[...CATEGORIES, "Избранное"].map(c => <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={`flex min-h-[40px] items-center gap-1 rounded-full px-4 py-2 text-[13px] font-bold ${category === c ? "text-white" : "bg-[var(--purple-soft)] text-[var(--muted)]"}`} style={category === c ? primaryStyle : undefined}>{c === "Избранное" && <Heart size={14} fill={category === c ? "#fff" : "none"} color={category === c ? "#fff" : "var(--muted)"} />}{c}{c === "Избранное" && favoriteDishes.length > 0 ? ` (${favoriteDishes.length})` : ""}</button>)}</div>
                  {filtered.length === 0 ? <CatEmpty phrase={category === "Избранное" ? "В избранном пока пусто. Кот ищет любимое блюдо" : "Ничего не найдено. Кот понюхал — пусто"} /> : (
                    <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8">{filtered.map(d => {
                      const qty = cartQty(d.id); const rec = cart.find(r => r.value.dishId === d.id);
                      return (
                        <article key={d.id} className="relative flex min-w-0 flex-col overflow-hidden">
                          <div className="absolute right-1.5 top-1.5 z-10">{heartBtn(d.id, "dish", d.name)}</div>
                          <button onClick={() => openDetail(d)} className="block w-full min-w-0 max-w-full text-left">
                            <DishArt dish={d} h={minimalist ? 96 : 118} />
                            <h2 className="mt-2.5 block line-clamp-2 min-w-0 overflow-hidden font-display text-[17px] font-bold leading-tight text-[var(--ink)] [overflow-wrap:anywhere] [text-overflow:ellipsis]">{d.name}</h2>
                            {!minimalist && <p className="mt-0.5 block line-clamp-2 min-w-0 overflow-hidden text-[12.5px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere] [text-overflow:ellipsis]">{d.desc}</p>}
                            {!minimalist && (
                              <p className="mt-1 flex min-w-0 items-center gap-1 overflow-hidden text-[12px] text-[var(--muted)]">
                                <Star size={12} className="shrink-0" fill="var(--ink)" color="var(--ink)" />
                                <span className="min-w-0 flex-1 truncate">{d.rating.toFixed(1)} • {d.portion}{d.tags.length > 0 ? ` • ${d.tags.join(" • ")}` : ""}</span>
                              </p>
                            )}
                          </button>
                          <div className="mt-auto flex min-w-0 items-center justify-between gap-2 overflow-hidden pt-1.5">
                            <b className={`font-display text-[16px] font-bold ${priceCls}`}>{d.price} ₽</b>
                            {qty === 0 ? (
                              <button onClick={() => handleAddClick(d, 1)} aria-label="Добавить" aria-disabled={!isOpen || d.available === false} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${(!isOpen || d.available === false) ? "opacity-40" : ""}`} style={primaryStyle}><Plus size={20} /></button>
                            ) : (
                              <div className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--purple-soft)] p-1">
                                <button disabled={busy} onClick={() => rec && setQty(rec, qty - 1)} className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink)]" aria-label="Убавить"><Minus size={16} /></button>
                                <span className="min-w-[20px] text-center font-display text-[14px] font-bold text-[var(--ink)]" aria-label={`В корзине: ${qty}`}>{qty}</span>
                                <button disabled={busy} onClick={() => { if (!isOpen) { showToast("Трак сейчас закрыт"); return; } if (d.available === false) { showToast("Блюдо временно недоступно"); return; } rec && setQty(rec, qty + 1); }} className="flex h-9 w-9 items-center justify-center rounded-full text-white" style={primaryStyle} aria-label="Прибавить"><Plus size={16} /></button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}</div>
                  )}
                </div>
              )}

              {view === "cart" && (
                <div>
                  {cartDetailed.length === 0 ? (
                    <div><CatEmpty phrase="Корзина пуста. Кот ждёт вкусненького" /><button onClick={() => setView("menu")} className={`w-full rounded-full py-4 font-display text-[16px] font-bold ${primaryBtn}`} style={primaryStyle}>Перейти в меню</button></div>
                  ) : (
                    <div>
                      <div>{cartDetailed.map(({ record, dish }) => (
                        <div key={record.id} className="flex gap-3 border-b border-[var(--line)] px-1 py-4"><div className="w-[86px] shrink-0"><DishArt dish={dish} h={86} /></div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><p className="font-display text-[15px] font-extrabold leading-tight text-[var(--ink)] [overflow-wrap:anywhere]">{dish.name}</p><button onClick={() => removeItem(record)} className="shrink-0 text-[var(--muted)]" aria-label="Удалить блюдо"><Trash2 size={18} /></button></div><p className="mt-1 text-[13px] text-[var(--muted)]">{dish.price} ₽ / шт</p>{record.value.notes && <p className="mt-1 text-[12px] text-[var(--lavender)] [overflow-wrap:anywhere]">Заметка: {record.value.notes}</p>}<div className="mt-2 flex items-center justify-between"><div className="flex items-center gap-3 rounded-full bg-[var(--input)] border border-[var(--line)] px-1 py-1"><button disabled={busy} onClick={() => setQty(record, record.value.qty - 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[var(--ink)]" aria-label="Убавить"><Minus size={14} /></button><b className="text-[var(--ink)]">{record.value.qty}</b><button disabled={busy} onClick={() => setQty(record, record.value.qty + 1)} className="flex h-7 w-7 items-center justify-center rounded-full text-white" style={primaryStyle} aria-label="Прибавить"><Plus size={14} /></button></div><b className={priceCls}>{dish.price * record.value.qty} ₽</b></div></div></div>
                      ))}</div>

                      <div className="mt-8 px-1"><p className="font-display text-[18px] font-bold text-[var(--ink)]">Промокод</p><div className="mt-2 flex gap-2"><input value={promoInput} onChange={e => setPromoInput(e.target.value)} placeholder={firstActivePromo ? firstActivePromo.code : "Промокод"} className={`${inputCls} min-w-0 flex-1 rounded-full px-4 py-3 text-[15px] font-bold uppercase`} /><button onClick={applyPromo} className={`shrink-0 rounded-full px-4 py-3 text-[14px] font-bold ${grayBtn}`}>Применить</button></div>{promoMsg && <p className="mt-2 text-[13px] font-semibold text-[var(--lavender)]">{promoMsg}</p>}{firstActivePromo && appliedPromoCode !== firstActivePromo.code && <p className="mt-2 text-center text-[13px] font-bold text-[var(--coral)]">{firstActivePromo.code} — скидка {firstActivePromo.discount}%{firstActivePromo.minOrder > 0 ? ` на заказ от ${firstActivePromo.minOrder} ₽` : " на первый заказ"}</p>}</div>

                      <div className="mt-8 px-1 text-[14px] text-[var(--muted)]"><div className="flex justify-between py-1"><span>Подытог</span><b className="text-[var(--ink)]">{subtotal} ₽</b></div>{discount > 0 && appliedPromo && <div className="flex justify-between py-1 text-[var(--coral)]"><span>Скидка {appliedPromo.discount}% ({appliedPromo.code})</span><b>−{discount} ₽</b></div>}{appliedPromo && discount === 0 && <p className="py-1 text-[12px] font-bold text-[var(--coral)]">Промокод {appliedPromo.code} действует от {appliedPromo.minOrder} ₽</p>}<div className="flex justify-between py-1"><span>Сервисный сбор</span><b className="text-[var(--ink)]">30 ₽</b></div><div className="mt-2 flex justify-between border-t border-dashed border-[var(--line)] pt-3"><span className="font-display font-black text-[var(--ink)]">Итого</span><b className={`font-display text-[20px] ${priceCls}`}>{total} ₽</b></div></div>

                      <div className="mt-8 px-1"><h2 className="font-display text-[21px] font-bold text-[var(--ink)]">Оформление</h2><div className="mt-3 space-y-3"><label className="block"><span className="mb-1 flex items-center gap-1 text-[13px] font-bold text-[var(--ink)]"><User size={14} /> Имя</span><input value={name} onChange={e => setName(e.target.value)} placeholder="Как к вам обращаться" className={`${inputCls} rounded-2xl px-4 py-3`} /></label><label className="block"><span className="mb-1 flex items-center gap-1 text-[13px] font-bold text-[var(--ink)]"><Phone size={14} /> Телефон</span><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+7 ___ ___-__-__" inputMode="tel" className={`${inputCls} rounded-2xl px-4 py-3`} /></label><p className="text-[13px] font-bold text-[var(--ink)]">Время получения</p><div className="grid grid-cols-2 gap-2">{PICKUPS.map(p => <button key={p.id} onClick={() => setPickup(p.id)} className={`rounded-2xl border px-3 py-3 text-[13px] font-bold ${pickup === p.id ? "border-[var(--coral)] bg-[var(--purple-soft)] text-[var(--coral)]" : "border-[var(--line)] bg-white text-[var(--muted)]"}`}>{p.label}</button>)}</div><p className="text-[13px] font-bold text-[var(--ink)]">Способ оплаты</p><div className="space-y-2">{[{ label: "Картой", icon: CreditCard }, { label: "Наличные", icon: Banknote }, { label: "QR", icon: QrCode }].map(o => <button key={o.label} onClick={() => setPayment(o.label)} className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left font-bold ${payment === o.label ? "border-[var(--coral)] bg-[var(--purple-soft)] text-[var(--ink)]" : "border-[var(--line)] bg-white text-[var(--muted)]"}`}><o.icon size={19} /><span className="flex-1">{o.label}</span>{payment === o.label && <Check size={18} className="text-[var(--coral)]" />}</button>)}</div><label className="block"><span className="mb-1 flex items-center gap-1 text-[13px] font-bold text-[var(--ink)]"><MessageSquare size={14} /> Комментарий</span><textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Например: без лука, пожалуйста" rows={2} className={`${inputCls} resize-none rounded-2xl px-4 py-3 [overflow-wrap:anywhere]`} /></label></div>{formError && <p className="mt-3 rounded-xl border border-[var(--coral)]/50 bg-white px-3 py-2 text-[13px] font-bold text-[var(--coral)]">{formError}</p>}<button disabled={busy} onClick={checkout} className={`mt-4 w-full rounded-full py-4 font-display text-[16px] font-black ${primaryBtn}`} style={primaryStyle}>{busy ? "Оформляем…" : `Оформить заказ • ${total} ₽`}</button></div>
                    </div>
                  )}
                </div>
              )}

              {view === "chat" && chatListView}

              {view === "orders" && (
                <div>
                  {orders.length === 0 ? (
                    <div><CatEmpty phrase="Заказов пока нет. Кот уже разогрел сковороду" /><button onClick={() => setView("menu")} className={`w-full rounded-full py-4 font-display text-[16px] font-bold ${primaryBtn}`} style={primaryStyle}>Выбрать блюдо</button></div>
                  ) : (
                    <div>{[...orders].reverse().map(o => (
                      <article key={o.id} className="border-b border-[var(--line)] px-1 py-5">
                        <div className="flex items-start justify-between gap-3"><div><p className="font-display text-[20px] font-black text-[var(--ink)]">{o.value.number}</p><p className="text-[12px] text-[var(--muted)]">{o.value.createdLabel}</p></div><span className={`rounded-full px-3 py-1.5 text-[12px] font-bold border ${o.value.status === 2 ? "bg-[var(--coral)]/10 text-[var(--coral)] border-[var(--coral)]/40" : "bg-[var(--purple-soft)] text-[var(--lavender)] border-[var(--line)]"}`}>{STATUSES[o.value.status]}</span></div>
                        <div className="mt-4 grid grid-cols-2 gap-2 text-center"><div className="rounded-2xl bg-[var(--input)] border border-[var(--line)] p-3"><p className="text-[11px] font-bold text-[var(--muted)]">Код получения</p><p className="font-display text-[22px] font-black tracking-[0.2em] text-[var(--coral)]">{o.value.code}</p></div><div className="rounded-2xl bg-[var(--input)] border border-[var(--line)] p-3"><p className="text-[11px] font-bold text-[var(--muted)]">Примерное время</p><p className="mt-1 flex items-center justify-center gap-1 font-bold text-[var(--ink)]"><Clock size={14} /> {o.value.pickup}</p></div></div>
                        <div className="mt-4 flex items-center justify-between px-1">{STATUSES.map((s, i) => <div key={s} className="flex flex-col items-center gap-1 text-center"><span className={`flex h-9 w-9 items-center justify-center rounded-full ${i <= o.value.status ? "bg-[var(--coral)] text-white" : "bg-white text-[var(--muted)] border border-[var(--line)]"}`}>{i === 0 ? <BellRing size={16} /> : i === 1 ? <ChefHat size={16} /> : i === 2 ? <PackageCheck size={16} /> : <HandPlatter size={16} />}</span><span className={`text-[10px] font-bold leading-tight ${i <= o.value.status ? "text-[var(--ink)]" : "text-[var(--muted)]"}`}>{s}</span></div>)}</div>
                        <div className="mt-4 rounded-2xl bg-[var(--input)] border border-[var(--line)] p-3 text-[13px] text-[var(--muted)]">{o.value.items.map((it, idx) => <div key={idx} className="flex justify-between gap-2 py-1"><span className="[overflow-wrap:anywhere]">{it.qty} × {it.name}</span><b className="shrink-0 text-[var(--ink)]">{it.price * it.qty} ₽</b></div>)}<div className="mt-2 flex justify-between border-t border-dashed border-[var(--line)] pt-2"><span className="font-bold text-[var(--ink)]">Итого</span><b className={priceCls}>{o.value.total} ₽</b></div></div>
                        <p className="mt-3 text-[13px] text-[var(--muted)]">Получатель: <b className="text-[var(--ink)] [overflow-wrap:anywhere]">{o.value.name}</b> • Оплата: {o.value.payment}</p>
                        <button onClick={() => setChatOrder(o)} className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full py-3 font-bold ${grayBtn}`}><MessageCircle size={17} /> Чат по заказу {chatForOrder(o.id).length > 0 ? `• ${chatForOrder(o.id).length} сообщ.` : ""}</button>
                        {o.value.status === 3 && !hasReviewFor(o.id) && <button onClick={() => { setReviewOrder(o); setReviewRating(5); setReviewText(""); setReviewError(""); }} className={`mt-2 w-full rounded-full py-3.5 font-bold ${primaryBtn}`} style={primaryStyle}>Оставить отзыв</button>}
                        {o.value.status === 3 && hasReviewFor(o.id) && <p className="mt-2 flex items-center justify-center gap-1 rounded-full bg-[var(--purple-soft)] border border-[var(--line)] py-3 text-center text-[13px] font-bold text-[var(--lavender)]"><CheckCheck size={16} /> Отзыв отправлен — спасибо!</p>}
                        {o.value.status < 3 && <button disabled={busy} onClick={() => advanceOrder(o)} className={`mt-3 w-full rounded-full py-3.5 font-bold disabled:opacity-60 ${grayBtn}`}>Симулировать следующий статус</button>}
                        {o.value.status === 3 && <p className="mt-3 rounded-full bg-[var(--purple-soft)] border border-[var(--line)] py-3 text-center text-[13px] font-bold text-[var(--lavender)]">Заказ выдан. Приятного аппетита!</p>}
                      </article>
                    ))}</div>
                  )}
                </div>
              )}
            </>
          )}
        </main>

        {role === "owner" ? (
          <nav className="z-20 border-t border-[var(--line)] bg-[var(--surface)] px-2 pb-3 pt-2">
            <div className="grid grid-cols-3">{[{ id: "queue", label: "Сейчас", icon: Flame }, { id: "truck", label: "Мой трак", icon: Truck }, { id: "people", label: "Люди", icon: Users }].map(n => { const active = n.id === "queue" ? ownerView === "queue" : n.id === "truck" ? ["truck", "menu", "studio", "dashboard"].includes(ownerView) : ["people", "chat", "reviews"].includes(ownerView); return <button key={n.id} onClick={() => setOwnerView(n.id as any)} aria-pressed={active} className={`relative flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[12px] font-bold ${active ? "text-[var(--coral)]" : "text-[var(--muted)]"}`}><n.icon size={23} />{n.label}{n.id === "queue" && stats.queue > 0 && <span className="absolute right-[calc(50%-24px)] top-0 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--coral)] px-1 text-[10px] font-bold text-white">{stats.queue}</span>}{n.id === "people" && unreadCount > 0 && <span className="absolute right-[calc(50%-20px)] top-1 h-2.5 w-2.5 rounded-full bg-[var(--coral)]" />}</button>; })}</div>
          </nav>
        ) : (
          <nav className="z-20 border-t border-[var(--line)] bg-[var(--surface)] px-2 pb-3 pt-2">
            <div className="grid grid-cols-4">{[{ id: "menu", label: "Меню", icon: UtensilsCrossed }, { id: "map", label: "Карта", icon: MapIcon }, { id: "cart", label: "Корзина", icon: ShoppingBag }, { id: "profile", label: "Моё", icon: Cat }].map(n => { const active = n.id === "profile" ? ["profile", "orders", "badges", "chat", "reviews"].includes(view) : view === n.id; return <button key={n.id} onClick={() => setView(n.id as any)} aria-pressed={active} className={`relative flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[12px] font-bold ${active ? "text-[var(--coral)]" : "text-[var(--muted)]"}`}><n.icon size={23} />{n.label}{n.id === "cart" && cartCount > 0 && <span className="absolute right-[calc(50%-24px)] top-0 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--coral)] px-1 text-[10px] font-bold text-white">{cartCount}</span>}{n.id === "profile" && unreadCount > 0 && <span className="absolute right-[calc(50%-20px)] top-1 h-2.5 w-2.5 rounded-full bg-[var(--coral)]" />}</button>; })}</div>
          </nav>
        )}

        {showNotifications && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true">
            <div className="flex min-h-full items-start justify-center p-4 pt-6"><div className="w-full max-w-[400px] rounded-[24px] border border-[var(--line)] bg-white p-5 shadow-xl">
              <div className="flex items-start justify-between gap-2"><div><h2 className="font-display text-[20px] font-black text-[var(--ink)]">Уведомления</h2><p className="text-[12px] text-[var(--muted)]">{role === "owner" ? "Для владельца" : "Для гостя"} • Непрочитанных: {unreadCount}</p></div><button onClick={() => setShowNotifications(false)} className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-white text-[var(--ink)]" aria-label="Закрыть уведомления"><X size={18} /></button></div>
              {myNotifications.length > 0 && <button disabled={busy || unreadCount === 0} onClick={markAllNotificationsRead} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-[var(--coral)] bg-white py-3 text-[13px] font-bold text-[var(--coral)] disabled:opacity-50"><CheckCheck size={16} /> Отметить все прочитанными</button>}
              <div className="mt-3 space-y-2">{myNotifications.length === 0 ? <p className="rounded-[20px] border border-dashed border-[var(--line)] bg-[var(--input)] p-4 text-center text-[14px] text-[var(--muted)]">Пока нет уведомлений</p> : myNotifications.map(n => (
                <div key={n.id} className="flex gap-3 rounded-[18px] border border-[var(--line)] bg-[var(--input)] p-3"><span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.value.read ? "bg-[#E8DCCB]" : "bg-[var(--coral)]"}`} aria-label={n.value.read ? "Прочитано" : "Не прочитано"} /><div className="min-w-0"><p className="text-[13px] leading-snug text-[var(--ink)] [overflow-wrap:anywhere]">{n.value.text}</p><p className="mt-1 flex items-center gap-1 text-[11px] text-[var(--muted)]"><Clock size={11} /> {n.value.createdLabel}{n.value.orderNumber ? ` • ${n.value.orderNumber}` : ""}</p></div></div>
              ))}</div>
              <button onClick={() => setShowNotifications(false)} className="mt-3 w-full py-2 text-[14px] font-bold text-[var(--muted)]">Закрыть</button>
            </div></div>
          </div>
        )}

        {chatOrder && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true">
            <div className="flex min-h-full items-end justify-center sm:items-center"><div className="mx-auto flex w-full max-w-[430px] flex-col overflow-hidden rounded-t-[28px] border border-[var(--line)] bg-white shadow-xl sm:rounded-[28px]" style={{ minHeight: "70dvh" }}>
              <div className="flex items-center gap-3 border-b border-[var(--line)] bg-[var(--cream)] px-4 py-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white font-display font-black" style={primaryStyle}>F</span><div className="min-w-0 flex-1"><p className="font-display text-[16px] font-black text-[var(--ink)]">Чат по заказу {chatOrder.value.number}</p><p className="text-[12px] text-[var(--muted)]">Cheshire Kitchen • {STATUSES[chatOrder.value.status]}</p></div><button onClick={() => setChatOrder(null)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-white text-[var(--ink)]" aria-label="Закрыть чат"><X size={18} /></button></div>
              <div className="flex-1 space-y-3 overflow-y-auto bg-[var(--page-2)] p-4" style={{ maxHeight: "52dvh" }}>
                {chatForOrder(chatOrder.id).length === 0 ? <CatEmpty small phrase="Сообщений пока нет. Кот на связи" /> : chatForOrder(chatOrder.id).map(m => (
                  <div key={m.id} className={`flex ${m.value.sender === "owner" ? "justify-end" : "justify-start"}`}><div className={`max-w-[80%] rounded-[18px] px-3.5 py-2.5 ${m.value.sender === "owner" ? "rounded-br-md text-white" : "rounded-bl-md border border-[var(--line)] bg-white text-[var(--ink)]"}`} style={m.value.sender === "owner" ? primaryStyle : undefined}><p className="text-[11px] font-bold opacity-80">{m.value.sender === "owner" ? "Трак" : "Гость"}</p><p className="mt-0.5 text-[14px] leading-snug [overflow-wrap:anywhere]">{m.value.text}</p><p className="mt-1 text-right text-[10px] opacity-70">{m.value.createdLabel}</p></div></div>
                ))}
              </div>
              <div className="border-t border-[var(--line)] bg-white p-3"><div className="flex flex-wrap gap-1.5">{QUICK_REPLIES.map(q => <button key={q} onClick={() => sendChatMessage(q, chatOrder, role)} disabled={chatBusy} className="rounded-full border border-[var(--line)] bg-[var(--input)] px-3 py-1.5 text-[12px] font-bold text-[var(--lavender)]">{q}</button>)}</div>
                <form className="mt-2 flex gap-2" onSubmit={e => { e.preventDefault(); sendChatMessage(chatInput, chatOrder, role); }}><input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Напишите сообщение…" className={`${inputCls} min-w-0 flex-1 rounded-full px-4 py-3 text-[14px]`} /><button type="submit" disabled={chatBusy || !chatInput.trim()} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-50`} style={primaryStyle} aria-label="Отправить сообщение"><Send size={18} /></button></form>
              </div>
            </div></div>
          </div>
        )}

        {reviewOrder && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true">
            <div className="flex min-h-full items-center justify-center p-4"><div className="w-full max-w-[400px] rounded-[24px] border border-[var(--line)] bg-white p-5 shadow-xl">
              <div className="flex items-start justify-between gap-2"><h2 className="font-display text-[20px] font-black text-[var(--ink)]">Оставить отзыв</h2><button onClick={() => setReviewOrder(null)} className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-white text-[var(--ink)]" aria-label="Закрыть отзыв"><X size={18} /></button></div>
              <p className="mt-1 text-[13px] text-[var(--muted)]">Заказ {reviewOrder.value.number} • {reviewOrder.value.name}</p>
              <p className="mt-4 text-[13px] font-bold text-[var(--ink)]">Ваша оценка</p><div className="mt-1"><Stars value={reviewRating} onPick={setReviewRating} /></div>
              <label className="mt-4 block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Расскажите, как вам было</span><textarea value={reviewText} onChange={e => setReviewText(e.target.value)} placeholder="Что понравилось? Что можно улучшить?" rows={3} className={`${inputCls} resize-none rounded-2xl px-4 py-3 [overflow-wrap:anywhere]`} /></label>
              {reviewError && <p className="mt-3 rounded-xl border border-[var(--coral)]/50 bg-white px-3 py-2 text-[13px] font-bold text-[var(--coral)]">{reviewError}</p>}
              <div className="mt-4 flex gap-2"><button onClick={() => setReviewOrder(null)} className="flex-1 rounded-full border border-[var(--line)] bg-white py-3.5 font-bold text-[var(--muted)]">Отмена</button><button disabled={reviewBusy} onClick={submitReview} className={`flex-1 rounded-full py-3.5 font-bold ${primaryBtn}`} style={primaryStyle}>{reviewBusy ? "Отправляем…" : "Отправить отзыв"}</button></div>
            </div></div>
          </div>
        )}

        {confirmDelete && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true">
            <div className="flex min-h-full items-center justify-center p-4"><div className="w-full max-w-[360px] rounded-[24px] border border-[var(--line)] bg-white p-5 shadow-xl"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--coral)]/10 text-[var(--coral)]"><Trash2 size={22} /></div><h2 className="mt-3 text-center font-display text-[19px] font-black text-[var(--ink)]">Удалить блюдо?</h2><p className="mt-1 text-center text-[14px] text-[var(--muted)] [overflow-wrap:anywhere]">«{confirmDelete.name}» исчезнет из меню гостей.</p><div className="mt-4 flex gap-2"><button onClick={() => setConfirmDelete(null)} className="flex-1 rounded-full border border-[var(--line)] bg-white py-3.5 font-bold text-[var(--muted)]">Отмена</button><button disabled={ownerBusy} onClick={() => deleteDish(confirmDelete)} className={`flex-1 rounded-full py-3.5 font-bold ${primaryBtn}`} style={primaryStyle}>Удалить</button></div></div></div>
          </div>
        )}

        {selected && role === "guest" && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true">
            <div className="flex min-h-full items-end justify-center sm:items-center">
              <div className="mx-auto w-full max-w-[430px] overflow-hidden rounded-t-[28px] border border-[var(--line)] bg-white shadow-[0_8px_30px_rgba(180,120,60,0.2)] sm:rounded-[28px]">
                <div className="relative"><DishArt dish={selected} big /><button onClick={() => setSelected(null)} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-white text-[var(--ink)] shadow" aria-label="Закрыть"><X size={19} /></button></div>
                <div className="max-h-[62dvh] overflow-y-auto p-5">
                  <div className="flex items-start justify-between gap-3"><h2 className="font-display text-[24px] font-black leading-tight text-[var(--ink)] [overflow-wrap:anywhere]">{selected.name}</h2><b className={`shrink-0 font-display text-[22px] ${priceCls}`}>{selected.price} ₽</b></div>
                  <p className="mt-1 flex items-center gap-2 text-[13px] font-semibold text-[var(--muted)]"><span className="flex items-center gap-1"><Star size={14} fill="#FFC53D" color="#FFC53D" /> {selected.rating.toFixed(1)}</span><span>• {selected.portion}</span><span>• {selected.time}</span></p>
                  <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{selected.desc}</p>
                  <p className="mt-4 font-display font-black text-[var(--ink)]">Состав</p><div className="mt-2 flex flex-wrap gap-2">{selected.ingredients.map(x => <span key={x} className="rounded-full bg-[var(--input)] border border-[var(--line)] px-3 py-1.5 text-[13px] font-semibold text-[var(--lavender)]">{x}</span>)}</div>
                  <p className="mt-4 text-[13px] text-[var(--muted)]">Аллергены: <b className="text-[var(--ink)]">{selected.allergens}</b></p>
                  <label className="mt-4 block"><span className="mb-1 block text-[13px] font-bold text-[var(--ink)]">Пожелание к блюду</span><textarea value={detailNotes} onChange={e => setDetailNotes(e.target.value)} placeholder="Например: без лука" rows={2} className={`${inputCls} resize-none rounded-2xl px-4 py-3 [overflow-wrap:anywhere]`} /></label>
                  <div className="mt-4 flex items-center justify-between rounded-full bg-[var(--input)] p-1.5"><button onClick={() => setDetailQty(Math.max(1, detailQty - 1))} className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink)]" aria-label="Убавить"><Minus /></button><span className="font-display text-[18px] font-bold text-[var(--ink)]">{detailQty} шт</span><button onClick={() => setDetailQty(detailQty + 1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--page)]" aria-label="Прибавить"><Plus /></button></div>
                  <button onClick={() => handleAddClick(selected, detailQty, detailNotes)} className={`mt-4 w-full rounded-full py-4 font-display text-[16px] font-black ${primaryBtn} ${(!isOpen || selected.available === false) ? "opacity-60" : ""}`} style={primaryStyle}>{!isOpen ? "Сейчас закрыто" : selected.available === false ? "Нет в наличии" : `Добавить в корзину • ${selected.price * detailQty} ₽`}</button>
                  <button onClick={() => setSelected(null)} className="mt-2 w-full py-2 text-[14px] font-bold text-[var(--muted)]">Закрыть</button>
                </div>
              </div>
            </div>
          </div>
        )}
        {selectedTruck && role === "guest" && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true">
            <div className="flex min-h-full items-end justify-center sm:items-center">
              <div className="mx-auto w-full max-w-[430px] rounded-t-[28px] border border-[var(--line)] bg-[var(--surface)] p-5 text-center shadow-xl sm:rounded-[28px]">
                <div className="flex items-start justify-between gap-2"><span className="w-9" /><h2 className="min-w-0 flex-1 font-display text-[24px] font-black leading-tight text-[var(--ink)] [overflow-wrap:anywhere]">{selectedTruck.name}</h2><button onClick={() => setSelectedTruck(null)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]" aria-label="Закрыть карточку трака"><X size={18} /></button></div>
                <p className="mt-1 text-[13px] font-semibold text-[var(--muted)] [overflow-wrap:anywhere]">{selectedTruck.cuisine} • {selectedTruck.area}</p>
                <p className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                  <span className={`rounded-full px-3 py-1.5 text-[12px] font-bold border ${selectedTruck.status === "Открыто" ? "bg-[var(--purple-soft)] text-[var(--lavender)] border-[var(--line)]" : selectedTruck.status === "Скоро закрытие" ? "bg-[var(--cream-deep)] text-[var(--coral)] border-[var(--line)]" : "bg-[var(--surface)] text-[var(--muted)] border-[var(--line)]"}`}>{selectedTruck.status}</span>
                  <span className="flex items-center gap-1 rounded-full bg-[var(--input)] border border-[var(--line)] px-3 py-1.5 text-[12px] font-bold text-[var(--ink)]"><Star size={12} fill="#FFC53D" color="#FFC53D" /> {selectedTruck.rating.toFixed(1)}</span>
                  <span className="rounded-full bg-[var(--input)] border border-[var(--line)] px-3 py-1.5 text-[12px] font-bold text-[var(--ink)]">{selectedTruck.distanceKm.toFixed(1).replace(".", ",")} км • {selectedTruck.walkMin} мин пешком</span>
                  {selectedTruck.lat == null && <span className="rounded-full bg-[var(--surface)] border border-dashed border-[var(--line)] px-3 py-1.5 text-[12px] font-bold text-[var(--muted)]">Не на карте</span>}
                </p>
                <p className="mt-3 text-[14px] leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{selectedTruck.desc}</p>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-[13px] font-bold text-[var(--ink)]"><Clock size={15} className="text-[var(--coral)]" /> {selectedTruck.hours}</p>
                <p className="mt-1.5 flex items-start justify-center gap-1 text-[13px] text-[var(--muted)]"><MapPin size={14} className="mt-0.5 shrink-0" /><span className="[overflow-wrap:anywhere]">{selectedTruck.address}</span></p>
                <p className="mt-4 font-display text-[16px] font-black text-[var(--ink)]">Популярные блюда</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">{selectedTruck.popular.map(d => <span key={d} className="rounded-full bg-[var(--input)] border border-[var(--line)] px-3 py-1.5 text-[13px] font-semibold text-[var(--lavender)] [overflow-wrap:anywhere]">{d}</span>)}</div>
                {selectedTruck.id === "cheshire" && (
                  <div className="mt-4 text-left">
                    <p className="flex items-center justify-between font-display text-[16px] font-black text-[var(--ink)]"><span>Отзывы гостей</span><span className="flex items-center gap-1 text-[13px]"><Star size={14} fill="#FFC53D" color="#FFC53D" /> {avgRating.toFixed(1)} • {allReviews.length}</span></p>
                    <div className="mt-2 space-y-2">{allReviews.slice(0, 3).map(r => (
                      <article key={r.id} className="rounded-[18px] border border-[var(--line)] bg-[var(--input)] p-3">
                        <div className="flex items-center gap-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--purple-soft)] font-display text-[13px] font-black text-[var(--lavender)]">{r.name.charAt(0)}</span><p className="min-w-0 flex-1 font-bold text-[var(--ink)] [overflow-wrap:anywhere]">{r.name}</p><Stars value={r.rating} /></div>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{r.text}</p>
                        {r.reply && <p className="mt-2 rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-2.5 text-[12px] text-[var(--ink)] [overflow-wrap:anywhere]"><b>Ответ трака:</b> {r.reply}</p>}
                      </article>
                    ))}</div>
                  </div>
                )}
                <button onClick={() => { setSelectedTruck(null); setView("reviews"); }} className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-display text-[15px] font-bold ${grayBtn}`}><Star size={17} /> Отзывы</button>
                <button onClick={() => { setSelectedTruck(null); setView("menu"); }} className={`mt-2 w-full rounded-full py-4 font-display text-[16px] font-black ${primaryBtn}`} style={primaryStyle}>Смотреть меню</button>
                {selectedTruck.lat != null && selectedTruck.lng != null && selectedTruck.mapLabel ? (
                  <a href={mapsDirectionsUrl({ label: selectedTruck.mapLabel, lat: selectedTruck.lat, lng: selectedTruck.lng })} target="_blank" rel="noopener" className={`mt-2 flex w-full items-center justify-center gap-2 rounded-full py-4 font-display text-[16px] font-bold ${grayBtn}`}><Navigation size={18} /> Построить маршрут</a>
                ) : <p className="mt-2 rounded-full border border-dashed border-[var(--line)] bg-[var(--input)] py-3.5 text-[13px] font-bold text-[var(--muted)]">Маршрут недоступен: трак не на карте</p>}
                <button onClick={() => setSelectedTruck(null)} className="mt-2 w-full py-2 text-[14px] font-bold text-[var(--muted)]">Закрыть</button>
              </div>
            </div>
          </div>
        )}

        {badgeCelebration && (
          <div className="fixed bottom-36 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-[380px] -translate-x-1/2 rounded-[22px] border border-[var(--coral)]/40 bg-white p-4 text-center shadow-[0_8px_30px_rgba(180,120,60,0.25)]" role="status">
            <p className="flex items-center justify-center gap-2 font-display text-[18px] font-black text-[var(--coral)]"><Trophy size={20} /> Значок получен!</p>
            <p className="mt-1 text-[14px] font-bold text-[var(--ink)] [overflow-wrap:anywhere]">{badgeCelebration}</p>
            <button onClick={() => { setBadgeCelebration(""); setView("badges"); }} className="mt-3 w-full rounded-full py-2.5 text-[13px] font-bold text-white" style={primaryStyle}>Посмотреть значки</button>
          </div>
        )}

        {menuSheet && menuFormat !== "tv" && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true" aria-label="Меню для печати / экрана">
            <div className="flex min-h-full items-start justify-center p-4"><div className="w-full max-w-[430px] overflow-hidden rounded-[24px] border border-[var(--line)] bg-white shadow-xl">
              <div className="border-b border-[var(--line)] bg-[var(--surface)] p-4"><div className="flex items-start justify-between gap-2"><h2 className="font-display text-[19px] font-black text-[var(--ink)]">Меню для печати / экрана</h2><button onClick={() => setMenuSheet(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]" aria-label="Закрыть"><X size={18} /></button></div><div className="mt-3">{menuFormatChooser}</div></div>
              <div className="p-5 text-center" style={{ background: menuFormat === "print" ? "#FFFFFF" : truckDesign.body }}><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full" style={{ background: menuFormat === "print" ? truckDesign.body : "rgba(255,255,255,0.2)" }}><TruckLogo logo={truckDesign.logo} size={28} /></div><p className="mt-2 font-display text-[26px] font-black leading-tight [overflow-wrap:anywhere]" style={{ color: menuFormat === "print" ? "#2B1A12" : "#FFFFFF" }}>{truckDesign.name}</p><p className="text-[13px] [overflow-wrap:anywhere]" style={{ color: menuFormat === "print" ? "#8A7A6E" : "rgba(255,255,255,0.9)" }}>{truckDesign.slogan}</p></div>
              <div className="p-5">{CATEGORIES.filter(c => c !== "Все").map(cat => { const items = effectiveDishes.filter(d => d.category === cat); if (!items.length) return null; return (<div key={cat} className="mb-5"><h3 className="border-b-2 pb-1 font-display text-[18px] font-black text-[var(--ink)]" style={{ borderColor: truckDesign.body }}>{cat}</h3><div className="mt-2 space-y-2">{items.map(d => <div key={d.id} className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-bold text-[14px] text-[var(--ink)] [overflow-wrap:anywhere]">{d.name}{d.available === false && <span className="ml-2 text-[11px] font-bold text-[var(--coral)]">нет в наличии</span>}</p><p className="text-[12px] text-[var(--muted)] [overflow-wrap:anywhere]">{d.desc}</p></div><b className="shrink-0 text-[var(--coral)]">{d.price} ₽</b></div>)}</div></div>); })}</div>
              <div className="mx-5 mb-5 rounded-2xl bg-[var(--cream)] border border-[var(--line)] p-3 text-center"><p className="font-display text-[15px] font-black text-[var(--coral)]">Промокод CHESHIRE10 — скидка 10% на первый заказ</p><p className="mt-1 text-[12px] text-[var(--muted)]">Самовывоз • Улица вкусов, 12</p></div>
              <div className="flex gap-2 px-5 pb-5"><button onClick={() => setMenuSheet(false)} className="flex-1 rounded-full border border-[var(--line)] bg-white py-3 font-bold text-[var(--muted)]">Закрыть</button><button onClick={() => setMenuSheet(false)} className={`flex-1 rounded-full py-3 font-bold ${primaryBtn}`} style={primaryStyle}>Готово</button></div>
            </div></div>
          </div>
        )}

        {menuSheet && menuFormat === "tv" && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true" aria-label="Меню для печати / экрана">
            <div className="flex min-h-full items-start justify-center p-3"><div className="w-full max-w-[760px]">
              <div className="mb-3 rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-4"><div className="flex items-start justify-between gap-2"><h2 className="font-display text-[19px] font-black text-[var(--ink)]">Меню для печати / экрана</h2><button onClick={() => setMenuSheet(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]" aria-label="Закрыть"><X size={18} /></button></div><div className="mt-3">{menuFormatChooser}</div></div>
              <div ref={tvRef} className="overflow-hidden rounded-[24px] bg-[#1A1210] p-5 text-white sm:p-8">
                <div className="flex items-center justify-between gap-3"><div><p className="font-display text-[34px] font-black leading-none [overflow-wrap:anywhere]">{truckDesign.name}</p><p className="mt-2 text-[16px] text-white/80 [overflow-wrap:anywhere]">{truckDesign.slogan}</p></div><span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full" style={{ background: truckDesign.body }}><TruckLogo logo={truckDesign.logo} size={36} /></span></div>
                <div className="mt-6 grid gap-6 sm:grid-cols-2">{CATEGORIES.filter(c => c !== "Все").map(cat => { const items = effectiveDishes.filter(d => d.category === cat && d.available !== false); if (!items.length) return null; return (<div key={cat}><h3 className="font-display text-[24px] font-black" style={{ color: "#FFC53D" }}>{cat}</h3><div className="mt-3 space-y-3">{items.map(d => <div key={d.id} className="flex items-baseline justify-between gap-3"><p className="text-[19px] font-bold leading-tight [overflow-wrap:anywhere]">{d.name}</p><b className="shrink-0 font-display text-[21px] text-[#FFC53D]">{d.price} ₽</b></div>)}</div></div>); })}</div>
                <p className="mt-7 rounded-2xl bg-white/10 p-4 text-center font-display text-[20px] font-black">CHESHIRE10 — скидка 10% на первый заказ</p>
              </div>
              <div className="mt-3 flex gap-2"><button onClick={openTvFullscreen} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white py-3.5 font-bold text-[var(--ink)]"><Maximize2 size={18} /> Открыть TV на весь экран</button><button onClick={() => setMenuSheet(false)} className="rounded-full border border-white/40 px-5 py-3.5 font-bold text-white">Закрыть</button></div>
            </div></div>
          </div>
        )}

        {showTheme && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true" aria-label="Оформление">
            <div className="flex min-h-full items-end justify-center sm:items-center"><div className="mx-auto w-full max-w-[430px] rounded-t-[28px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-xl sm:rounded-[28px]">
              <div className="flex items-start justify-between gap-2"><div><h2 className="font-display text-[22px] font-black text-[var(--ink)]">Оформление</h2><p className="mt-1 text-[13px] text-[var(--muted)]">Изменения применяются сразу на всех экранах.</p></div><button onClick={() => setShowTheme(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]" aria-label="Закрыть настройки темы"><X size={18} /></button></div>

              <button type="button" onClick={() => toggleMinimalist(!minimalist, true)} disabled={themeBusy} aria-pressed={minimalist} aria-label="Минимализм" className="mt-5 flex w-full items-center justify-between gap-3 rounded-[20px] border border-[var(--line)] bg-[var(--input)] px-4 py-3.5 text-left">
                <span className="min-w-0"><span className="block font-display text-[16px] font-black text-[var(--ink)]">Минимализм</span><span className="block text-[12px] text-[var(--muted)] [overflow-wrap:anywhere]">Чистый интерфейс: только главное</span></span>
                <span className="relative h-7 w-[52px] shrink-0 rounded-full transition-colors duration-300" style={{ background: minimalist ? theme.accent : "#E8DCCB" }}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ${minimalist ? "left-[27px]" : "left-1"}`} /></span>
              </button>

              <p className="mt-5 text-[13px] font-bold text-[var(--ink)]">Тема</p>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-full border border-[var(--line)] bg-[var(--input)] p-1" role="group" aria-label="Режим темы">
                {(["light", "dark"] as ThemeMode[]).map(m => <button key={m} disabled={themeBusy} onClick={() => updateTheme({ mode: m })} aria-pressed={theme.mode === m} className={`rounded-full px-2 py-3 text-[13px] font-bold ${theme.mode === m ? "text-white" : "text-[var(--muted)]"}`} style={theme.mode === m ? primaryStyle : undefined}>{m === "light" ? "Светлая" : "Тёмная"}</button>)}
              </div>

              <p className="mt-5 text-[13px] font-bold text-[var(--ink)]">Акцент</p>
              <div className="mt-2 flex flex-wrap gap-2">{ACCENTS.map(a => <button key={a.id} disabled={themeBusy} onClick={() => updateTheme({ accent: a.id })} aria-label={a.label} aria-pressed={theme.accent === a.id} title={a.label} className={`h-11 w-11 rounded-full border-4 ${theme.accent === a.id ? "border-[var(--ink)]" : "border-white shadow"}`} style={{ background: a.id }} />)}</div>
              <p className="mt-1 text-[12px] font-bold text-[var(--muted)]">{ACCENTS.find(a => a.id === theme.accent)?.label}</p>

              <p className="mt-5 text-[13px] font-bold text-[var(--ink)]">Язык</p>
              <div ref={themeLangRef} className="relative mt-2">
                <button type="button" onClick={() => setLangMenu(prev => prev === "theme" ? null : "theme")} aria-haspopup="listbox" aria-expanded={langMenu === "theme"} aria-label={`Язык: ${currentLang.code}`} className="flex min-h-[48px] w-full items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--input)] px-4 py-3 text-left text-[15px] font-bold text-[var(--ink)]">
                  <Globe size={18} className="shrink-0 text-[var(--coral)]" />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{`${currentLang.flag} ${currentLang.name} — ${currentLang.code}`}</span>
                  <ChevronDown size={17} className={`shrink-0 text-[var(--muted)] transition-transform duration-150 ${langMenu === "theme" ? "rotate-180" : ""}`} />
                </button>
                {langMenuList("theme")}
              </div>

              <button onClick={() => setShowTheme(false)} className="mt-4 w-full py-2 text-[14px] font-bold text-[var(--muted)]">Закрыть</button>
            </div></div>
          </div>
        )}

        {toast && <div className="fixed bottom-24 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-[380px] -translate-x-1/2 items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-white px-4 py-3 text-center text-[13px] font-bold text-[var(--ink)] shadow-[0_8px_30px_rgba(180,120,60,0.2)]"><Check size={16} className="shrink-0 text-[var(--coral)]" /><span className="[overflow-wrap:anywhere]">{toast}</span></div>}
      </div>
    </div>
  );
}
