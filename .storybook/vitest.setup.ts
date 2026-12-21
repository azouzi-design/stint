// Story tests only: popups and menus open without their fade. `popup-in` starts at opacity 0, which `toBeVisible`
// reports as hidden, so a check made right after opening failed at random. The closing animation stays on.
const still = document.createElement('style')
still.textContent = ':root { --animate-popup-in: none; }'
document.head.append(still)
