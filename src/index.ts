import type { App, Plugin } from 'vue';
import './styles/main.css';

import ChartStudio from './components/ChartStudio.vue';
import ChartPreview from './components/ChartPreview.vue';
import DataEditor from './components/DataEditor.vue';
import StyleEditor from './components/StyleEditor.vue';
import JsonPanel from './components/JsonPanel.vue';
import JsonViewer from './components/JsonViewer.vue';
import OptionField from './components/OptionField.vue';
import ModalDialog from './components/ModalDialog.vue';
import ImportDialog from './components/ImportDialog.vue';
import PresetDialog from './components/PresetDialog.vue';
import PresetThumbnail from './components/PresetThumbnail.vue';
import ToastStack from './components/ToastStack.vue';
import ChartTypePicker from './components/ChartTypePicker.vue';
import ChartTypeGlyph from './components/ChartTypeGlyph.vue';
import DatasetCard from './components/DatasetCard.vue';
import CombinationGuide from './components/CombinationGuide.vue';

export {
  ChartStudio,
  ChartPreview,
  DataEditor,
  StyleEditor,
  JsonPanel,
  JsonViewer,
  OptionField,
  ModalDialog,
  ImportDialog,
  PresetDialog,
  PresetThumbnail,
  ToastStack,
  ChartTypePicker,
  ChartTypeGlyph,
  DatasetCard,
  CombinationGuide,
};

export { useHistory } from './composables/useHistory';
export { useTheme } from './composables/useTheme';

export * from './lib/combinations';
export * from './lib/constants';
export * from './lib/factory';
export * from './lib/excel';
export * from './lib/presets';
export * from './lib/toast';
export * from './lib/utils';
export { Chart } from './lib/chartjs';
export type * from './types/chart';

export const version = '1.0.2';

const components = {
  ChartStudio,
  ChartPreview,
  DataEditor,
  StyleEditor,
  JsonPanel,
  JsonViewer,
  OptionField,
  ModalDialog,
  ImportDialog,
  PresetDialog,
  PresetThumbnail,
  ToastStack,
  ChartTypePicker,
  ChartTypeGlyph,
  DatasetCard,
  CombinationGuide,
};

/** Optional global registration: `app.use(VueChartJsUiForm)`. */
const plugin: Plugin = {
  install(app: App) {
    for (const [name, component] of Object.entries(components)) {
      app.component(name, component as never);
    }
  },
};

export default plugin;
