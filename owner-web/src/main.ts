import { createOwnerApi } from './api';
import { mountOwnerPage } from './app';
import { fontFaces } from './fonts';
import { tokenFromHash } from './link';
import { resizeToJpeg } from './photo';
import { cssVariables } from './tokens';
import './styles.css';

const style = document.createElement('style');
style.textContent = `${fontFaces()}\n${cssVariables()}`;
document.head.append(style);

const config = __OWNER_CONFIG__;
const token = tokenFromHash(window.location.hash);
const configured = Boolean(config.url && config.anonKey);
const root = document.getElementById('app');
if (root) {
  mountOwnerPage(root, {
    api: configured && token ? createOwnerApi(config, token) : null,
    problem: configured ? 'invalid' : 'notConfigured',
    languages: navigator.languages,
    resize: resizeToJpeg,
  });
}
