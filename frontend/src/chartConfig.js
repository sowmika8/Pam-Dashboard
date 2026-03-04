// Reduce Canvas2D getImageData warning (Chart.js, rrweb, etc.): request software path when context will be read frequently
if (typeof HTMLCanvasElement !== 'undefined' && HTMLCanvasElement.prototype.getContext) {
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (contextType, contextAttributes) {
    if (contextType === '2d' && typeof contextAttributes === 'object' && contextAttributes !== null) {
      contextAttributes = { ...contextAttributes, willReadFrequently: true };
    } else if (contextType === '2d') {
      contextAttributes = { willReadFrequently: true };
    }
    return origGetContext.call(this, contextType, contextAttributes);
  };
}

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

// Register all Chart.js components (BarController + LineController for mixed bar/line charts)
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default ChartJS;
