import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { CONTACT_TEXTS } from '../util';

@Component({
  selector: 'app-contact-form',
  templateUrl: './contact-form.html',
  styleUrl: './contact-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactForm {
  protected readonly texts = CONTACT_TEXTS;

  constructor() {
    // Page title matches the h1 (2.4.2), from the same string.
    inject(Title).setTitle(CONTACT_TEXTS.title);
  }
}
