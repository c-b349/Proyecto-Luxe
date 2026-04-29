import { Injectable, signal, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Producto } from '../models/producto.model';

@Injectable({ providedIn: 'root' })
export class CarritoService {
  private platformId = inject(PLATFORM_ID);

  private productosSignal = signal<Producto[]>(this.cargarDesdeStorage());

  productos = this.productosSignal.asReadonly();

  private cargarDesdeStorage(): Producto[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      const data = localStorage.getItem('carrito');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  private guardarEnStorage(lista: Producto[]) {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('carrito', JSON.stringify(lista));
    }
  }

  agregar(producto: Producto) {
    this.productosSignal.update(lista => {
      const nueva = [...lista, producto];
      this.guardarEnStorage(nueva);
      return nueva;
    });
  }

  quitar(id: number) {
    const lista = this.productosSignal();
    const index = lista.findIndex(p => p.id === id);
    if (index !== -1) {
      const nueva = [...lista];
      nueva.splice(index, 1);
      this.productosSignal.set(nueva);
      this.guardarEnStorage(nueva);
    }
  }

  vaciar() {
    this.productosSignal.set([]);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('carrito');
    }
  }

  total(): number {
    return this.productosSignal().reduce((acc, p) => acc + p.price, 0);
  }

  exportarXML() {
    const productos = this.productosSignal();

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<recibo>\n`;

    for (const p of productos) {
      xml += `  <producto>\n`;
      xml += `    <id>${p.id}</id>\n`;
      xml += `    <nombre>${this.escapeXml(p.name)}</nombre>\n`;
      xml += `    <precio>${p.price}</precio>\n`;
      if (p.description) {
        xml += `    <descripcion>${this.escapeXml(p.description)}</descripcion>\n`;
      }
      xml += `  </producto>\n`;
    }

    xml += `  <total>${this.total()}</total>\n`;
    xml += `</recibo>`;

    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'recibo.xml';
    a.click();

    URL.revokeObjectURL(url);
  }

  private escapeXml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&apos;');
  }
}