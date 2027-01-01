import type { z } from 'zod';
import { pedidoColoniaSchema, valorColonia, LINKS_COLONIA } from './colonia';
async function hash(token: string) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))).map(x => x.toString(16).padStart(2,'0')).join(''); }
export async function iniciarPedido(data: z.infer<typeof pedidoColoniaSchema>) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const id=crypto.randomUUID(), token=crypto.randomUUID();
  const extensoes = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'};
  const caminho = data.mime ? `${id}/comprovante.${extensoes[data.mime]}` : null;
  const { error } = await supabaseAdmin.from('colonia_pedidos').insert({id,nome_responsavel:data.nome_responsavel,nome_crianca:data.nome_crianca,telefone:data.telefone,quantidade:data.quantidade,dias:[...data.dias].sort(),valor:valorColonia(data.quantidade),forma:data.forma,comprovante:caminho,token_hash:await hash(token)});
  if(error) throw new Error('Não foi possível salvar o pedido. Tente novamente.');
  if(caminho) {
    const {data: upload,error: uploadError}=await supabaseAdmin.storage.from('colonia-comprovantes').createSignedUploadUrl(caminho);
    if(uploadError || !upload) throw new Error('O pedido foi iniciado, mas não foi possível preparar o comprovante.');
    return {id,token,caminho,uploadToken:upload.token,link:null};
  }
  return {id,token,caminho:null,uploadToken:null,link:LINKS_COLONIA[data.quantidade] ?? null};
}
export async function concluirPedido(data: {id:string;token:string}) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const {data:p,error}=await supabaseAdmin.from('colonia_pedidos').select('id,token_hash,comprovante,status,created_at').eq('id',data.id).single();
  if(error || !p || p.token_hash !== await hash(data.token) || Date.now()-Date.parse(p.created_at)>3600000) throw new Error('Não foi possível validar o pedido.');
  if(!p.comprovante) throw new Error('Este pedido não possui comprovante Pix.');
  if(p.status==='confirmado' || p.status==='comprovante_enviado') return {id:p.id};
  const {data:files,error:fileError}=await supabaseAdmin.storage.from('colonia-comprovantes').list(p.id,{limit:1});
  if(fileError || !files?.some(f => `${p.id}/${f.name}`===p.comprovante)) throw new Error('O comprovante não foi recebido. Envie novamente.');
  const {error:saveError}=await supabaseAdmin.from('colonia_pedidos').update({status:'comprovante_enviado'}).eq('id',p.id).eq('status','aguardando_pagamento');
  if(saveError) throw new Error('Não foi possível concluir o envio. Tente novamente.');
  return {id:p.id};
}
