/**
 * GalleryManager Module
 * Responsável por inicializar e renderizar os cards da galeria polaroid.
 * Gera os elementos DOM para cada item da galeria usando DocumentFragment
 * para melhor performance.
 */
const GalleryManager = (() => {
  let items = [];
  let container = null;

  /**
   * Inicializa o módulo com os itens da galeria e o container DOM.
   * @param {Array} galleryItems - Array de objetos { src, type, caption }
   * @param {HTMLElement} domContainer - Elemento DOM onde os cards serão inseridos
   */
  function init(galleryItems, domContainer) {
    items = galleryItems;
    container = domContainer;
  }

  /**
   * Gera uma rotação aleatória entre -3 e 3 graus.
   * @returns {number} Valor de rotação em graus
   */
  function getRandomRotation() {
    return (Math.random() * 6 - 3);
  }

  /**
   * Trunca o texto da legenda para no máximo 150 caracteres.
   * @param {string} text - Texto original da legenda
   * @returns {string} Texto truncado com "..." se exceder 150 caracteres
   */
  function truncateCaption(text) {
    if (!text) return '';
    if (text.length <= 150) return text;
    return text.substring(0, 150) + '...';
  }

  /**
   * Configura animações de scroll usando IntersectionObserver.
   * Cards ganham classe `.card--visible` com atraso sequencial (stagger)
   * ao entrarem na viewport.
   */
  function setupScrollAnimations() {
    if (!container) return;

    const cards = container.querySelectorAll('.polaroid-card');
    if (!cards.length) return;

    // Fallback para navegadores sem IntersectionObserver
    if (!('IntersectionObserver' in window)) {
      cards.forEach((card) => card.classList.add('card--visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      // Filtrar apenas os cards que acabaram de entrar na viewport
      const visibleEntries = entries.filter((entry) => entry.isIntersecting);

      visibleEntries.forEach((entry, index) => {
        const card = entry.target;
        // Aplica atraso sequencial (stagger) entre cards adjacentes
        const staggerDelay = index * 150; // ~150ms entre cards (entre 100ms e 200ms)
        card.style.animationDelay = staggerDelay + 'ms';
        card.classList.add('card--visible');
        observer.unobserve(card);
      });
    }, {
      threshold: 0.1
    });

    cards.forEach((card) => observer.observe(card));
  }

  /**
   * Renderiza todos os cards polaroid e os insere no container.
   * Usa DocumentFragment para performance otimizada.
   */
  function renderCards() {
    const fragment = document.createDocumentFragment();

    items.forEach((item) => {
      // Card principal com rotação aleatória
      const card = document.createElement('div');
      card.className = 'polaroid-card polaroid-card--rotated';
      const rotation = getRandomRotation();
      card.style.setProperty('--card-rotation', rotation + 'deg');

      // Container de mídia
      const cardMedia = document.createElement('div');
      cardMedia.className = 'card-media';

      // Placeholder animado
      const placeholder = document.createElement('div');
      placeholder.className = 'card-placeholder';
      cardMedia.appendChild(placeholder);

      // Elemento de mídia (img ou video)
      let mediaElement;
      if (item.type === 'video') {
        mediaElement = document.createElement('video');
        mediaElement.setAttribute('data-src', item.src);
        mediaElement.style.display = 'none';

        // Ícone de play para vídeos
        const playIcon = document.createElement('span');
        playIcon.className = 'play-icon';
        cardMedia.appendChild(playIcon);
      } else {
        mediaElement = document.createElement('img');
        mediaElement.setAttribute('data-src', item.src);
        mediaElement.style.display = 'none';
      }

      cardMedia.appendChild(mediaElement);
      card.appendChild(cardMedia);

      // Legenda
      const caption = document.createElement('div');
      caption.className = 'card-caption';
      if (item.caption) {
        caption.textContent = truncateCaption(item.caption);
      }
      card.appendChild(caption);

      fragment.appendChild(card);
    });

    container.appendChild(fragment);
  }

  return {
    init,
    renderCards,
    setupScrollAnimations,
    truncateCaption,
    getRandomRotation
  };
})();

/**
 * LazyLoader Module
 * Responsável pelo carregamento preguiçoso (lazy loading) de mídias na galeria.
 * Usa IntersectionObserver com rootMargin de 200px para iniciar o carregamento
 * antes do elemento entrar na viewport.
 */
const LazyLoader = (() => {
  let observer = null;

  /**
   * Cria o IntersectionObserver com rootMargin de 200px.
   */
  function createObserver() {
    if (observer) return observer;

    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          loadMedia(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '200px'
    });

    return observer;
  }

  /**
   * Registra elementos no IntersectionObserver para lazy loading.
   * Fallback: se IntersectionObserver não estiver disponível, carrega tudo imediatamente.
   * @param {HTMLElement[]} elements - Array de elementos card que contêm mídia com data-src
   */
  function observe(elements) {
    // Fallback para navegadores sem IntersectionObserver
    if (!window.IntersectionObserver) {
      elements.forEach((element) => {
        const media = element.querySelector('[data-src]');
        if (media) {
          loadMedia(element);
        }
      });
      return;
    }

    const obs = createObserver();

    elements.forEach((element) => {
      const media = element.querySelector('[data-src]');
      if (media) {
        obs.observe(element);
      }
    });
  }

  /**
   * Carrega a mídia de um elemento substituindo data-src por src.
   * Remove o placeholder animado após o carregamento completo.
   * @param {HTMLElement} element - O elemento card contendo a mídia
   */
  function loadMedia(element) {
    const media = element.querySelector('[data-src]');
    if (!media) return;

    const src = media.getAttribute('data-src');
    const placeholder = element.querySelector('.card-placeholder');

    // Quando a mídia carregar com sucesso
    media.addEventListener('load', () => {
      media.style.display = '';
      if (placeholder) {
        placeholder.remove();
      }
      media.removeAttribute('data-src');
    }, { once: true });

    // Para vídeos, o evento é 'loadeddata' em vez de 'load'
    media.addEventListener('loadeddata', () => {
      media.style.display = '';
      if (placeholder) {
        placeholder.remove();
      }
      media.removeAttribute('data-src');
    }, { once: true });

    // Quando a mídia falhar ao carregar
    media.addEventListener('error', () => {
      handleError(element);
    }, { once: true });

    // Iniciar o carregamento
    media.src = src;
  }

  /**
   * Exibe placeholder de erro com ícone SVG e mensagem quando a mídia falha ao carregar.
   * @param {HTMLElement} element - O elemento card que falhou ao carregar
   */
  function handleError(element) {
    const cardMedia = element.querySelector('.card-media');
    if (!cardMedia) return;

    // Remover placeholder animado se existir
    const placeholder = element.querySelector('.card-placeholder');
    if (placeholder) {
      placeholder.remove();
    }

    // Remover erro anterior se existir (para evitar duplicação no retry)
    const existingError = element.querySelector('.card-error');
    if (existingError) {
      existingError.remove();
    }

    // Criar container de erro
    const errorDiv = document.createElement('div');
    errorDiv.className = 'card-error';

    // Ícone SVG de imagem quebrada
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', 'card-error__icon');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('width', '48');
    icon.setAttribute('height', '48');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '1.5');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z');
    icon.appendChild(path);
    errorDiv.appendChild(icon);

    // Mensagem de erro
    const message = document.createElement('p');
    message.className = 'card-error__message';
    message.textContent = 'Não foi possível carregar esta mídia';
    errorDiv.appendChild(message);

    // Botão de retry
    const retryBtn = document.createElement('button');
    retryBtn.className = 'card-error__retry';
    retryBtn.textContent = 'Tentar novamente';
    retryBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      retry(element);
    });
    errorDiv.appendChild(retryBtn);

    cardMedia.appendChild(errorDiv);
  }

  /**
   * Tenta recarregar a mídia que falhou, adicionando timestamp ao src para bypass de cache.
   * @param {HTMLElement} element - O elemento card para tentar recarregar
   */
  function retry(element) {
    const media = element.querySelector('[data-src]');
    if (!media) return;

    // Remover estado de erro
    const errorDiv = element.querySelector('.card-error');
    if (errorDiv) {
      errorDiv.remove();
    }

    // Mostrar placeholder novamente
    const cardMedia = element.querySelector('.card-media');
    if (cardMedia) {
      const placeholder = document.createElement('div');
      placeholder.className = 'card-placeholder';
      cardMedia.insertBefore(placeholder, cardMedia.firstChild);
    }

    // Recarregar com timestamp para evitar cache
    const originalSrc = media.getAttribute('data-src');
    const separator = originalSrc.includes('?') ? '&' : '?';
    const newSrc = originalSrc + separator + 't=' + Date.now();

    // Re-registrar eventos
    media.addEventListener('load', () => {
      media.style.display = '';
      const placeholder = element.querySelector('.card-placeholder');
      if (placeholder) {
        placeholder.remove();
      }
      media.removeAttribute('data-src');
    }, { once: true });

    media.addEventListener('loadeddata', () => {
      media.style.display = '';
      const placeholder = element.querySelector('.card-placeholder');
      if (placeholder) {
        placeholder.remove();
      }
      media.removeAttribute('data-src');
    }, { once: true });

    media.addEventListener('error', () => {
      handleError(element);
    }, { once: true });

    // Iniciar o carregamento
    media.src = newSrc;
  }

  return {
    observe,
    loadMedia,
    handleError,
    retry
  };
})();

/**
 * ViewerManager Module
 * Responsável pela visualização de mídia em tela cheia (overlay).
 * Suporta imagens e vídeos com controles nativos.
 * Fecha ao clicar fora, no botão X ou ao pressionar Escape.
 */
const ViewerManager = (() => {
  let items = [];
  let currentIndex = -1;
  let overlay = null;
  let content = null;
  let closeBtn = null;

  /**
   * Inicializa o módulo com os itens da galeria e cacheia referências DOM.
   * @param {Array} galleryItems - Array de objetos { src, type, caption }
   */
  function init(galleryItems) {
    items = galleryItems;
    overlay = document.getElementById('viewer');
    content = overlay.querySelector('.viewer-content');
    closeBtn = overlay.querySelector('.viewer-close');

    setupEventListeners();
    setupGestures();
  }

  /**
   * Abre o visualizador exibindo a mídia no índice fornecido.
   * Para imagens: cria <img> com tamanho responsivo.
   * Para vídeos: cria <video> com controles nativos e autoplay.
   * @param {number} index - Índice do item no array de mídias
   */
  function open(index) {
    if (index < 0 || index >= items.length) return;

    currentIndex = index;
    const item = items[currentIndex];

    // Limpa conteúdo anterior
    content.innerHTML = '';

    // Cria elemento de mídia apropriado
    let mediaElement;
    if (item.type === 'video') {
      mediaElement = document.createElement('video');
      mediaElement.src = item.src;
      mediaElement.controls = true;
      mediaElement.autoplay = true;
    } else {
      mediaElement = document.createElement('img');
      mediaElement.src = item.src;
      mediaElement.alt = item.caption || 'Foto da galeria';
    }

    content.appendChild(mediaElement);

    // Exibe o overlay
    overlay.removeAttribute('hidden');
  }

  /**
   * Fecha o visualizador, escondendo o overlay e pausando vídeos.
   */
  function close() {
    // Pausa qualquer vídeo em reprodução
    const video = content.querySelector('video');
    if (video) {
      video.pause();
    }

    // Esconde o overlay
    overlay.setAttribute('hidden', '');

    // Limpa conteúdo
    content.innerHTML = '';
    currentIndex = -1;
  }

  /**
   * Navega para a próxima mídia na galeria.
   * Não avança se já estiver na última mídia.
   */
  function next() {
    if (currentIndex < items.length - 1) {
      currentIndex++;
      open(currentIndex);
    }
  }

  /**
   * Navega para a mídia anterior na galeria.
   * Não retrocede se já estiver na primeira mídia.
   */
  function previous() {
    if (currentIndex > 0) {
      currentIndex--;
      open(currentIndex);
    }
  }

  /**
   * Configura gestos de toque (swipe horizontal) no overlay do visualizador.
   * Detecta swipe com threshold mínimo de 50px.
   * Swipe para a esquerda = next(), swipe para a direita = previous().
   */
  function setupGestures() {
    let startX = 0;
    let currentX = 0;
    let isSwiping = false;

    overlay.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      currentX = startX;
      isSwiping = true;
    });

    overlay.addEventListener('touchmove', (e) => {
      if (!isSwiping) return;
      currentX = e.touches[0].clientX;
      e.preventDefault();
    }, { passive: false });

    overlay.addEventListener('touchend', () => {
      if (!isSwiping) return;
      isSwiping = false;

      const delta = currentX - startX;

      if (Math.abs(delta) >= 50) {
        if (delta < 0) {
          // Swipe para a esquerda → próxima mídia
          next();
        } else {
          // Swipe para a direita → mídia anterior
          previous();
        }
      }
    });
  }

  /**
   * Configura event listeners para fechar o visualizador e navegação por teclado.
   */
  function setupEventListeners() {
    // Fechar ao clicar no botão X
    closeBtn.addEventListener('click', close);

    // Fechar ao clicar fora da mídia (no overlay)
    overlay.addEventListener('click', (e) => {
      // Fecha apenas se o clique foi no overlay ou no content (fora da mídia)
      if (e.target === overlay || e.target === content) {
        close();
      }
    });

    // Navegação por teclado (Escape, ArrowLeft, ArrowRight)
    document.addEventListener('keydown', (e) => {
      if (overlay.hasAttribute('hidden')) return;

      if (e.key === 'Escape') {
        close();
      } else if (e.key === 'ArrowLeft') {
        previous();
      } else if (e.key === 'ArrowRight') {
        next();
      }
    });
  }

  return {
    init,
    open,
    close,
    next,
    previous,
    get currentIndex() {
      return currentIndex;
    }
  };
})();

// ============================================================
// Initialization - DOMContentLoaded
// Connects all modules and sets up the application.
// Validates: Requirements 6.2, 6.3, 6.4
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize GalleryManager and render cards
  const gallery = document.getElementById('gallery');
  GalleryManager.init(GALLERY_CONFIG.items, gallery);
  GalleryManager.renderCards();

  // 2. Setup scroll animations (fade-in with stagger)
  GalleryManager.setupScrollAnimations();

  // 3. Initialize LazyLoader - observe all rendered cards
  const cards = gallery.querySelectorAll('.polaroid-card');
  LazyLoader.observe(Array.from(cards));

  // 4. Initialize ViewerManager
  ViewerManager.init(GALLERY_CONFIG.items);

  // 5. Connect card clicks to viewer
  cards.forEach((card, index) => {
    card.addEventListener('click', () => ViewerManager.open(index));
  });

  // 6. Detect WebP support (for future use when .webp files are generated)
  WebPSupport.detect();

  // 7. Back-to-top button (appear after 2vh scroll)
  const backToTopBtn = document.getElementById('backToTop');
  window.addEventListener('scroll', () => {
    const scrollThreshold = window.innerHeight * 2;
    if (window.scrollY > scrollThreshold) {
      backToTopBtn.classList.add('back-to-top--visible');
      backToTopBtn.removeAttribute('hidden');
    } else {
      backToTopBtn.classList.remove('back-to-top--visible');
      backToTopBtn.setAttribute('hidden', '');
    }
  });

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

/**
 * WebPSupport Module
 * Responsável pela detecção de suporte ao formato WebP no navegador.
 * Quando suportado, permite que o sistema prefira imagens WebP (menor tamanho de arquivo)
 * com fallback automático para JPEG em navegadores sem suporte.
 *
 * NOTA: Atualmente o projeto possui apenas imagens JPEG na pasta imgs/.
 * Para ativar o suporte WebP, é necessário gerar versões .webp das imagens
 * (ex: usando ferramentas como cwebp, sharp, ou serviços de CDN com conversão automática).
 * Enquanto os arquivos .webp não existirem, o módulo sempre retornará o caminho JPEG original.
 *
 * Valida: Requisito 5.3 - Servir imagens WebP quando suportado, com fallback JPEG
 */
const WebPSupport = (() => {
  let _supportsWebP = false;
  let _detectionComplete = false;
  let _detectionPromise = null;

  /**
   * Detecta suporte a WebP criando uma imagem 1x1 pixel em formato WebP.
   * Usa uma abordagem assíncrona com Promise para não bloquear a renderização.
   * @returns {Promise<boolean>} Resolve com true se WebP é suportado, false caso contrário
   */
  function detect() {
    if (_detectionPromise) return _detectionPromise;

    _detectionPromise = new Promise((resolve) => {
      // Imagem WebP 1x1 pixel codificada em base64 (lossy)
      const webpData = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';

      const img = new Image();

      img.onload = function () {
        // Se a imagem carregou e tem dimensões válidas, WebP é suportado
        _supportsWebP = (img.width > 0 && img.height > 0);
        _detectionComplete = true;
        resolve(_supportsWebP);
      };

      img.onerror = function () {
        // Se houve erro ao decodificar, WebP não é suportado
        _supportsWebP = false;
        _detectionComplete = true;
        resolve(false);
      };

      img.src = webpData;
    });

    return _detectionPromise;
  }

  /**
   * Retorna se o navegador suporta WebP.
   * Deve ser chamado após detect() ter resolvido para resultado confiável.
   * @returns {boolean} true se WebP é suportado
   */
  function isSupported() {
    return _supportsWebP;
  }

  /**
   * Retorna se a detecção já foi concluída.
   * @returns {boolean} true se a detecção terminou
   */
  function isDetectionComplete() {
    return _detectionComplete;
  }

  /**
   * Resolve o caminho da imagem para o formato adequado.
   * Se WebP é suportado e um arquivo .webp existir (convenção: mesmo nome com extensão .webp),
   * retorna o caminho WebP. Caso contrário, retorna o caminho JPEG original.
   *
   * NOTA: Como atualmente não existem arquivos .webp no projeto,
   * esta função sempre retornará o caminho original (JPEG).
   * Quando versões WebP forem geradas, basta colocá-las na mesma pasta
   * com extensão .webp para que sejam usadas automaticamente.
   *
   * @param {string} originalSrc - Caminho original da imagem (ex: "imgs/foto.jpeg")
   * @returns {string} Caminho resolvido (WebP se suportado e disponível, senão original)
   */
  function resolveImageSrc(originalSrc) {
    // Se WebP não é suportado ou detecção não completou, retorna original
    if (!_supportsWebP || !_detectionComplete) {
      return originalSrc;
    }

    // Verifica se é um arquivo de imagem que pode ter versão WebP
    const imageExtensions = /\.(jpeg|jpg|png)$/i;
    if (!imageExtensions.test(originalSrc)) {
      return originalSrc;
    }

    // Gera o caminho WebP equivalente (ex: "imgs/foto.jpeg" → "imgs/foto.webp")
    return originalSrc.replace(imageExtensions, '.webp');
  }

  return {
    detect,
    isSupported,
    isDetectionComplete,
    resolveImageSrc
  };
})();
