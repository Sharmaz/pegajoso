// JavaScript files are compiled and minified during the build process to the assets/built folder. See available scripts in the package.json file.

// Import CSS
import "../css/screen.css";

// Import JS
import Alpine from "alpinejs";
import menuOpen from "./menuOpen";
import infiniteScroll from "./infiniteScroll";

window.Alpine = Alpine;
Alpine.start();

// Call the menu and infinite scroll functions
menuOpen();
infiniteScroll();