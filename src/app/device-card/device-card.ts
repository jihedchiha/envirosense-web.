import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Device } from '../models/device.model';

// Composant "présentation" : il affiche un appareil reçu du parent (@Input)
// et prévient le parent des actions (@Output). Il ne touche jamais à Firebase :
// c'est la liste (le parent) qui décide quoi faire.
@Component({
  selector: 'app-device-card',
  imports: [RouterLink],
  templateUrl: './device-card.html',
  styleUrl: './device-card.css'
})
export class DeviceCard {
  @Input({ required: true }) device!: Device;
  @Input() deleting = false;

  @Output() edit = new EventEmitter<Device>();
  @Output() delete = new EventEmitter<Device>();

  onEdit() {
    this.edit.emit(this.device);
  }

  onDelete() {
    this.delete.emit(this.device);
  }
}
