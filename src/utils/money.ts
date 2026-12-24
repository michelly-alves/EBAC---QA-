/**
 * Converte um valor exibido em reais ("R$1.234,56") para centavos (123456).
 * Trabalhar em centavos evita erro de ponto flutuante nas asserções de total.
 */
export function toCents(text: string): number {
  const normalized = text.replace(/[^\d,]/g, '').replace(',', '.');
  if (!normalized) throw new Error(`Não foi possível ler um valor monetário em: "${text}"`);
  return Math.round(Number(normalized) * 100);
}

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
