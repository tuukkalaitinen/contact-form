import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('renders a level-one heading', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const heading = (fixture.nativeElement as HTMLElement).querySelector('h1');
    expect(heading?.textContent).toContain('Contact form');
  });
});
