import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { pedidoColoniaSchema } from './colonia';
export const iniciarPedidoColonia = createServerFn({method:'POST'}).inputValidator((v: unknown) => pedidoColoniaSchema.parse(v)).handler(async ({data}) => {
  const { iniciarPedido } = await import('./colonia.server');
  return iniciarPedido(data);
});
export const concluirPedidoColonia = createServerFn({method:'POST'}).inputValidator((v: unknown) => z.object({id:z.string().uuid(),token:z.string().uuid()}).parse(v)).handler(async ({data}) => {
  const { concluirPedido } = await import('./colonia.server');
  return concluirPedido(data);
});
