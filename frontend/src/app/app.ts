import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NavbarComponent } from './layout/navbar/navbar.component';
import { CatalogComponent } from './features/catalog/catalog.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NavbarComponent, CatalogComponent],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
