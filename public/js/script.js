(() => {
    'use strict'
  
    // Fetch all the forms we want to apply custom Bootstrap validation styles to
    const forms = document.querySelectorAll('.needs-validation')
  
    // Loop over them and prevent submission
    Array.from(forms).forEach(form => {
      form.addEventListener('submit', event => {
        if (!form.checkValidity()) {
          event.preventDefault()
          event.stopPropagation()
        }
  
        form.classList.add('was-validated')
      }, false)
    })

    // Filter chips functionality
    const filterChips = document.querySelectorAll('.filter-chips button');
    filterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        // Map chip labels to country filters
        const filterMap = {
          '🏖 Beach': 'Mexico',
          '⛰ Mountain': 'United States',
          '🏡 Cabin': 'Canada',
          '🏙 City': 'Japan',
          '🌴 Tropical': 'Thailand'
        };
        const label = chip.textContent.trim();
        const country = filterMap[label];
        if (country) {
          const url = new URL(window.location.href);
          url.searchParams.set('country', country);
          window.location.href = url.toString();
        }
      });
    });

    // Wishlist button toggle
    const wishlistButtons = document.querySelectorAll('.wishlist-btn');
    wishlistButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const icon = btn.querySelector('i');
        if (icon.classList.contains('fa-regular')) {
          icon.classList.remove('fa-regular');
          icon.classList.add('fa-solid');
          btn.style.color = '#ff385c';
        } else {
          icon.classList.remove('fa-solid');
          icon.classList.add('fa-regular');
          btn.style.color = '';
        }
      });
    });
  })()
  