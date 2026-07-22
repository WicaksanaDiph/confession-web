/* ============================================================
   CONFESSION SITE — script.js
   ============================================================ */

$(document).ready(function () {

  /* ============================================================
     1. PARTICLE CANVAS — Falling hearts/petals in background
        (inspired by the reference image's floating particles)
     ============================================================ */
  (function initParticles() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let W = window.innerWidth;
    let H = window.innerHeight;
    canvas.width  = W;
    canvas.height = H;

    // Resize handler
    window.addEventListener('resize', () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width  = W;
      canvas.height = H;
    });

    // Particle shapes: mix of tiny hearts, dots, and blossoms
    const SHAPES = ['heart', 'dot', 'dot', 'dot']; // more dots than hearts
    const PARTICLE_COUNT = 38;

    class Particle {
      constructor() { this.reset(true); }

      reset(initial = false) {
        this.x      = Math.random() * W;
        this.y      = initial ? Math.random() * H : -20;  // start above viewport
        this.size   = Math.random() * 6 + 3;              // 3–9 px
        this.speed  = Math.random() * 0.6 + 0.2;          // slow drift
        this.drift  = (Math.random() - 0.5) * 0.4;        // horizontal sway
        this.opacity= Math.random() * 0.25 + 0.08;        // very subtle
        this.shape  = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        this.angle  = Math.random() * Math.PI * 2;
        this.spin   = (Math.random() - 0.5) * 0.02;
        this.color  = `hsla(${Math.floor(Math.random() * 30 + 340)}, 60%, 70%, ${this.opacity})`;
      }

      drawHeart(ctx) {
        const s = this.size;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.4);
        ctx.bezierCurveTo( s * 0.5, -s, s, -s * 0.3, 0,  s * 0.5);
        ctx.bezierCurveTo(-s,       -s * 0.3, -s * 0.5, -s, 0, -s * 0.4);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.restore();
      }

      drawDot(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
      }

      update() {
        this.y     += this.speed;
        this.x     += this.drift;
        this.angle += this.spin;
        if (this.y > H + 20) this.reset();
      }

      draw(ctx) {
        if (this.shape === 'heart') this.drawHeart(ctx);
        else                        this.drawDot(ctx);
      }
    }

    // Create particles
    const particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());

    function animate() {
      ctx.clearRect(0, 0, W, H);
      particles.forEach(p => { p.update(); p.draw(ctx); });
      requestAnimationFrame(animate);
    }
    animate();
  })();


  /* ============================================================
     2. NO BUTTON — Runaway behavior (desktop hover + mobile touch)
     ============================================================ */
  const $btnNo = $('#btn-no');
  let noMoved = false;

  function moveNoButton() {
    // First time: switch to fixed positioning
    if (!noMoved) {
      noMoved = true;
      const rect = $btnNo[0].getBoundingClientRect();
      // Anchor current position so it doesn't jump on first move
      $btnNo.css({ top: rect.top + 'px', left: rect.left + 'px' });
      $btnNo.addClass('runaway');
    }

    const btnW = $btnNo.outerWidth()  || 120;
    const btnH = $btnNo.outerHeight() || 48;
    const maxX = window.innerWidth  - btnW  - 10;
    const maxY = window.innerHeight - btnH  - 10;
    const minX = 10;
    const minY = 10;

    // Get the forbidden zone: #hero-content bounding rect + extra padding
    // so NO button never overlaps the title, subtitle, or YES button
    const PADDING = 24; // px breathing room around hero content
    const heroRect = document.getElementById('hero-content').getBoundingClientRect();
    const forbidden = {
      left:   heroRect.left   - PADDING,
      right:  heroRect.right  + PADDING,
      top:    heroRect.top    - PADDING,
      bottom: heroRect.bottom + PADDING,
    };

    // Helper: does a candidate position overlap the forbidden zone?
    function overlaps(x, y) {
      return !(
        x + btnW < forbidden.left  ||
        x        > forbidden.right ||
        y + btnH < forbidden.top   ||
        y        > forbidden.bottom
      );
    }

    // Retry up to 20 times to find a clear spot
    let newX, newY, attempts = 0;
    do {
      newX = Math.floor(Math.random() * (maxX - minX) + minX);
      newY = Math.floor(Math.random() * (maxY - minY) + minY);
      attempts++;
    } while (overlaps(newX, newY) && attempts < 20);

    $btnNo.css({ left: newX + 'px', top: newY + 'px' });
  }

  // Desktop: mouse enter
  $btnNo.on('mouseenter', moveNoButton);

  // Mobile: touch start
  $btnNo.on('touchstart', function (e) {
    e.preventDefault(); // prevent ghost click
    moveNoButton();
  });

  // Recalculate on resize / orientation change (clamp back into view)
  $(window).on('resize orientationchange', function () {
    if (!noMoved) return;
    const btnW = $btnNo.outerWidth()  || 120;
    const btnH = $btnNo.outerHeight() || 48;
    const curLeft = parseInt($btnNo.css('left')) || 0;
    const curTop  = parseInt($btnNo.css('top'))  || 0;
    $btnNo.css({
      left: Math.min(curLeft, window.innerWidth  - btnW  - 10) + 'px',
      top:  Math.min(curTop,  window.innerHeight - btnH  - 10) + 'px',
    });
  });

  /* ----
     Hide NO button when user scrolls past the hero section.
     We check if scrollY has gone beyond the hero's height.
     Uses a flag so fadeOut is only triggered once per scroll-away.
  ---- */
  let noHiddenByScroll = false;

  $(window).on('scroll', function () {
    const heroBottom = document.getElementById('hero').getBoundingClientRect().bottom;

    if (heroBottom < 0 && !noHiddenByScroll) {
      // User scrolled fully past hero — hide NO button
      noHiddenByScroll = true;
      $btnNo.fadeOut(300);
    } else if (heroBottom >= 0 && noHiddenByScroll) {
      // User scrolled back up into hero — show NO button again
      noHiddenByScroll = false;
      $btnNo.fadeIn(300);
    }
  });


  /* ============================================================
     3. YES BUTTON — Success + Confetti
     ============================================================ */
  $('#btn-yes').on('click', function () {
    // Swap hero content with success message
    $('#hero-content').fadeOut(400, function () {
      $('#success-message').fadeIn(500);
    });

    // Hide the runaway NO button (permanently)
    $btnNo.hide();

    // Hide scroll hint
    $('#scroll-hint').fadeOut(300);

    // Hide the "5 Reasons" section — slide up then remove from flow
    $('#reasons').slideUp(600);

    // Launch confetti
    launchConfetti();
  });


  /* ============================================================
     4. CONFETTI — Vanilla JS, no external library
     ============================================================ */
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    canvas.style.display = 'block';
    const ctx = canvas.getContext('2d');
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    const COLORS = [
      '#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF',
      '#FF922B', '#CC5DE8', '#F06595', '#74C0FC',
    ];
    const PIECE_COUNT = 180;

    class Confetti {
      constructor() { this.reset(); this.y = Math.random() * -100; }

      reset() {
        this.x      = Math.random() * canvas.width;
        this.y      = -15;
        this.w      = Math.random() * 10 + 5;
        this.h      = Math.random() * 5  + 3;
        this.color  = COLORS[Math.floor(Math.random() * COLORS.length)];
        this.angle  = Math.random() * Math.PI;
        this.spin   = (Math.random() - 0.5) * 0.18;
        this.vy     = Math.random() * 3   + 2;
        this.vx     = (Math.random() - 0.5) * 3;
        this.gravity= 0.05;
        this.alive  = true;
      }

      update() {
        this.x     += this.vx;
        this.vy    += this.gravity;
        this.y     += this.vy;
        this.angle += this.spin;
        if (this.y > canvas.height + 20) this.alive = false;
      }

      draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
        ctx.restore();
      }
    }

    let pieces = Array.from({ length: PIECE_COUNT }, () => new Confetti());
    let rafId;

    function animateConfetti() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces = pieces.filter(p => p.alive);
      pieces.forEach(p => { p.update(); p.draw(ctx); });

      if (pieces.length > 0) {
        rafId = requestAnimationFrame(animateConfetti);
      } else {
        // All done, hide canvas
        canvas.style.display = 'none';
      }
    }
    animateConfetti();
  }


  /* ============================================================
     5. INTERSECTION OBSERVER — Scroll fade-in for reason blocks
     ============================================================ */
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target); // animate once only
        }
      });
    },
    {
      threshold: 0.2, // trigger when 20% of element is visible
    }
  );

  // Observe all reason blocks + the heart-rant block
  document.querySelectorAll('.reason-block, .heart-rant').forEach(el => observer.observe(el));

}); // end document.ready
