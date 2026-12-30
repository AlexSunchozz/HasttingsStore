import Collapse from 'bootstrap/js/dist/collapse';
import 'bootstrap/js/dist/dropdown';
import 'bootstrap/js/dist/tab';
import Modal from 'bootstrap/js/dist/modal';
import Offcanvas from 'bootstrap/js/dist/offcanvas';
import Swiper from 'swiper';
import { Pagination, A11y, Keyboard, Autoplay, Navigation } from 'swiper/modules';
Object.assign(window, { Collapse, Modal, Offcanvas, Swiper, SwiperModules: { Pagination, A11y, Keyboard, Autoplay }, SwiperNavigation: Navigation });
