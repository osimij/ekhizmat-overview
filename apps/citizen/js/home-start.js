import { serviceIconParts } from '/design-system/js/service-icons.js';

// Keep the static sprite as the fallback. The moving parts use the same 24-unit drawing.
export function initHomeStart(steps, motion){
  if (!steps || !('IntersectionObserver' in window)) return;
  for (const svg of steps.querySelectorAll('.start-icon')){
    const id = svg.querySelector('use').getAttribute('href').split('#')[1];
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.innerHTML = serviceIconParts(id);
  }

  // Arm once per visit. A small scroll around the threshold must not restart the story.
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) steps.classList.replace('is-tracing', 'is-waiting');
    else if (entry.intersectionRatio >= .45) steps.classList.replace('is-waiting', 'is-tracing');
  }, { threshold:[0, .45] });

  function sync(){
    observer.disconnect();
    steps.classList.remove('is-tracing');
    const enabled = !motion.matches && !document.hidden;
    steps.classList.toggle('is-waiting', enabled);
    if (enabled) observer.observe(steps);
  }
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
}
