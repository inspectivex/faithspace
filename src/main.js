const hiScreen = document.getElementById('hiScreen');
const intro = document.getElementById('intro');
const input = document.getElementById('nameInput');
const continueBtn = document.getElementById('continueBtn');
const details = document.getElementById('details');
const nextBtn = document.getElementById('nextBtn');

// After 3s, fade out hi screen, then show intro screen
setTimeout(() => {
  hiScreen.classList.add('hidden');
  setTimeout(() => {
    intro.classList.add('visible');
  }, 1000);
}, 3000);

input.addEventListener('input', () => {
  continueBtn.disabled = input.value.trim() === '';
});

continueBtn.addEventListener('click', () => {
  const name = input.value.trim();
  if (!name) return;

  // Show welcome details text
  details.innerHTML = `Hi ${name}, welcome to FaithSpace. <br><br>
    This is your personal space — your journal, your thoughts, and your place with God.<br>
    Feel free to explore, express, and exhale.<br>
    Everything here is <em>for you</em>.`;
  details.classList.add('visible');

  // Start countdown & fade-in Next button transparent then solid
  setTimeout(() => {
    let countdown = 3;
    nextBtn.textContent = `Next (${countdown})`;
    nextBtn.classList.remove('hidden');
    nextBtn.classList.add('fade-in'); // make button visible but transparent
    nextBtn.disabled = true;

    const interval = setInterval(() => {
      countdown--;
      nextBtn.textContent = countdown > 0 ? `Next (${countdown})` : 'Next';

      if (countdown === 0) {
        clearInterval(interval);
        nextBtn.disabled = false;
        nextBtn.classList.remove('fade-in');
        nextBtn.classList.add('active'); // solid + hover active
      }
    }, 1000);
  }, 1000);
});

nextBtn.addEventListener('click', () => {
  document.body.style.transition = 'opacity 1s ease';
  document.body.style.opacity = '0';
  setTimeout(() => {
    window.location.href = '/login.html';
  }, 1000);
});
