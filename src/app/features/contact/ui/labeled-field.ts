import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Presentational wrapper for one form control: label, Optional marker, hint and error text.
 * The control itself is projected, so the parent keeps its [formField] binding and attributes.
 * Ids follow one convention the parent relies on for aria-describedby: `<id>-hint`, `<id>-error`.
 */
@Component({
  selector: 'app-labeled-field',
  templateUrl: './labeled-field.html',
  styleUrl: './labeled-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabeledField {
  /** The id of the projected control. */
  readonly controlId = input.required<string>();
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly error = input<string>();
  /** Text of the Optional marker. Leave unset for required fields. */
  readonly optionalText = input<string>();
}
