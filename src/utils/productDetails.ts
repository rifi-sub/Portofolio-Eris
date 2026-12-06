export interface ProductDetailItem {
  label: string;
  value: string;
}

export interface ProductDetailsConfig {
  title: string;
  items: ProductDetailItem[];
}

export const DEFAULT_PRODUCT_DETAILS_TITLE = 'DETALLES DE LA OBRA';

/**
 * Fallback estándar cuando un producto no tiene detalles personalizados guardados.
 */
export function getDefaultProductDetails(isDigital?: boolean): ProductDetailsConfig {
  return {
    title: DEFAULT_PRODUCT_DETAILS_TITLE,
    items: [
      {
        label: 'Formato',
        value: !isDigital ? 'Impresión Fine Art en papel Giclée 300g' : 'Archivo Digital HD (PDF + TIFF)',
      },
      {
        label: 'Edición',
        value: 'Firmada y numerada a mano por Ilustrísima Maestra',
      },
      {
        label: 'Envío',
        value: 'Tubo protector reforzado con certificado de autenticidad',
      },
    ],
  };
}

export const PRODUCT_DETAILS_TEMPLATES: Record<
  'print' | 'merch' | 'digital',
  { buttonLabel: string; config: ProductDetailsConfig }
> = {
  print: {
    buttonLabel: 'Print Fine Art',
    config: getDefaultProductDetails(false),
  },
  merch: {
    buttonLabel: 'Merch / Accesorios',
    config: {
      title: DEFAULT_PRODUCT_DETAILS_TITLE,
      items: [
        { label: 'Material', value: 'Acabado artesanal de alta calidad' },
        { label: 'Medidas', value: 'Tamaño estándar (consultar descripción)' },
        { label: 'Envío', value: 'Sobre protector acolchado con seguimiento' },
      ],
    },
  },
  digital: {
    buttonLabel: 'Digital',
    config: {
      title: DEFAULT_PRODUCT_DETAILS_TITLE,
      items: [
        { label: 'Formato', value: 'Archivo Digital HD (PDF + PNG)' },
        { label: 'Licencia', value: 'Uso personal incluido' },
        { label: 'Entrega', value: 'Descarga / envío digital tras confirmación' },
      ],
    },
  },
};

/**
 * Parsea `product.details` (JSON o objeto) devolviendo `isCustom: true` solo si fue configurado explícitamente.
 */
export function parseProductDetails(
  raw: unknown,
  isDigital?: boolean
): { isCustom: boolean; config: ProductDetailsConfig } {
  if (raw === null || raw === undefined || raw === '') {
    return { isCustom: false, config: getDefaultProductDetails(isDigital) };
  }

  let parsed: any = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { isCustom: false, config: getDefaultProductDetails(isDigital) };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { isCustom: false, config: getDefaultProductDetails(isDigital) };
    }
  }

  if (Array.isArray(parsed)) {
    const items = parsed
      .map((item) => ({
        label: String(item?.label || '').trim(),
        value: String(item?.value || '').trim(),
      }))
      .filter((item) => item.label || item.value);
    return {
      isCustom: true,
      config: { title: DEFAULT_PRODUCT_DETAILS_TITLE, items },
    };
  }

  if (parsed && typeof parsed === 'object') {
    const title = String(parsed.title || '').trim() || DEFAULT_PRODUCT_DETAILS_TITLE;
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .map((item: any) => ({
            label: String(item?.label || '').trim(),
            value: String(item?.value || '').trim(),
          }))
          .filter((item: ProductDetailItem) => item.label || item.value)
      : [];
    return {
      isCustom: true,
      config: { title, items },
    };
  }

  return { isCustom: false, config: getDefaultProductDetails(isDigital) };
}
