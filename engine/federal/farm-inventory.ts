// RC4060 pp. 56–60 and T4002 chapter 3. Use the loss before adjustments on each form.
import { EntryError } from '../entry-error';
import type { Farm } from '../input/sections/farming';
import { floorAtZero, minCents, subtract, ZERO } from '../money';
import { farmDollars } from './farm-dollars';
import { businessRows } from './self-employment';
import { show, type LineAmount, type Worksheet } from './worksheet';

export function farmInventory(form: Worksheet, entry: Farm, net: LineAmount) {
  const { input } = businessRows(form);
  const stock = entry.inventory;
  const loss = floorAtZero(subtract(ZERO, net.amount));
  if (entry.method === 'cash' && loss && !stock) {
    throw new EntryError('farming.inventory', 'Line ' + net.ref.line + ' shows a loss. Enter the purchased stock you still held at year-end and the value of all farm stock. Enter zero if none.');
  }
  const adjustments: LineAmount[] = [];
  if (stock && entry.method === 'cash') {
    // RC4060 p. 56 limits the election using the inventory values. Only
    // the two resulting adjustments are printed on the farm statement.
    const { purchasedValue: purchased, fairMarketValue: market } = stock;
    const mia = minCents(loss, purchased);
    // T4002 line 9942 allows cash cost for specified animals even above market.
    const limit = floorAtZero(subtract(market, mia));
    if (stock.optional > limit) throw new EntryError('farming.inventory.optional',
      'The optional adjustment cannot exceed the market value of all farm stock less the mandatory adjustment. Enter a smaller amount or zero.');
    const optional = entry.agriPrograms ? farmDollars(stock.optional, 'farming.inventory.optional') : stock.optional;
    const mandatory = entry.agriPrograms ? farmDollars(mia, 'farming.inventory.purchasedValue') : mia;
    if (optional) adjustments.push(form.money('9941', entry.agriPrograms ? 'Optional inventory adjustment – current year (if applicable)' : 'Optional inventory adjustment included in the current year',
      optional, `Chosen amount, up to ${show(market)} minus ${show(mia)} mandatory adjustment`,
      [input('inventory.optional'), input('inventory.fairMarketValue'), net, input('inventory.purchasedValue'), input('method')]));
    if (mandatory) adjustments.push(form.money('9942', entry.agriPrograms ? 'Mandatory inventory adjustment – current year (if applicable)' : 'Mandatory inventory adjustment included in the current year',
      mandatory, `Lesser of the loss of ${show(loss)} and purchased inventory of ${show(purchased)}`,
      [net, input('inventory.purchasedValue'), input('method')]));
  }
  return adjustments;
}
