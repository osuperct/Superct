export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      alunos: {
        Row: {
          created_at: string
          id: string
          idade: number | null
          matricula: string | null
          nascimento: string | null
          nome: string
          observacoes: string | null
          telefone_emergencia: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          idade?: number | null
          matricula?: string | null
          nascimento?: string | null
          nome: string
          observacoes?: string | null
          telefone_emergencia?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          idade?: number | null
          matricula?: string | null
          nascimento?: string | null
          nome?: string
          observacoes?: string | null
          telefone_emergencia?: string | null
          user_id?: string
        }
        Relationships: []
      }
      assinaturas_eletronicas: {
        Row: {
          assinado_em: string
          biometria: boolean
          biometria_credencial: string | null
          caminho: string | null
          created_at: string
          email: string | null
          hash_documento: string
          id: string
          ip: string | null
          login_verificado: boolean
          nome_assinante: string | null
          tipo: string
          ultimo_login: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string
          biometria?: boolean
          biometria_credencial?: string | null
          caminho?: string | null
          created_at?: string
          email?: string | null
          hash_documento: string
          id?: string
          ip?: string | null
          login_verificado?: boolean
          nome_assinante?: string | null
          tipo: string
          ultimo_login?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          assinado_em?: string
          biometria?: boolean
          biometria_credencial?: string | null
          caminho?: string | null
          created_at?: string
          email?: string | null
          hash_documento?: string
          id?: string
          ip?: string | null
          login_verificado?: boolean
          nome_assinante?: string | null
          tipo?: string
          ultimo_login?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      avaliacoes: {
        Row: {
          aluno_id: string
          comportamento: string
          conquistas: string[]
          coordenacao_motora: string
          created_at: string
          disciplina: string
          execucao_exercicios: string
          forca_resistencia: string
          id: string
          meta: string | null
          notas: NonNullable<Json>
          observacoes: string | null
          professor_id: string
          publicada: boolean
          publicada_em: string | null
          referencia: string
          respeito_empatia: string
          updated_at: string
          user_id: string
          velocidade_agilidade: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          comportamento?: string
          conquistas?: string[]
          coordenacao_motora?: string
          created_at?: string
          disciplina?: string
          execucao_exercicios?: string
          forca_resistencia?: string
          id?: string
          meta?: string | null
          notas?: NonNullable<Json>
          observacoes?: string | null
          professor_id: string
          publicada?: boolean
          publicada_em?: string | null
          referencia: string
          respeito_empatia?: string
          updated_at?: string
          user_id: string
          velocidade_agilidade?: string
        }
        Update: {
          aluno_id?: string
          comportamento?: string
          conquistas?: string[]
          coordenacao_motora?: string
          created_at?: string
          disciplina?: string
          execucao_exercicios?: string
          forca_resistencia?: string
          id?: string
          meta?: string | null
          notas?: NonNullable<Json>
          observacoes?: string | null
          professor_id?: string
          publicada?: boolean
          publicada_em?: string | null
          referencia?: string
          respeito_empatia?: string
          updated_at?: string
          user_id?: string
          velocidade_agilidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes_lidas: {
        Row: {
          avaliacao_id: string
          lida_em: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avaliacao_id: string
          lida_em?: string
          user_id: string
        }
        Update: {
          avaliacao_id?: string
          lida_em?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_lidas_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes_super: {
        Row: {
          aluno_id: string
          ano: number
          created_at: string
          dados: NonNullable<Json>
          id: string
          professor_id: string
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          ano?: number
          created_at?: string
          dados?: NonNullable<Json>
          id?: string
          professor_id: string
          tipo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          aluno_id?: string
          ano?: number
          created_at?: string
          dados?: NonNullable<Json>
          id?: string
          professor_id?: string
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_super_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes_super_lidas: {
        Row: {
          avaliacao_id: string
          lida_em: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avaliacao_id: string
          lida_em?: string
          user_id: string
        }
        Update: {
          avaliacao_id?: string
          lida_em?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_super_lidas_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes_super"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos: {
        Row: {
          alunos_destino: string[] | null
          autor_id: string
          created_at: string
          id: string
          imagem_url: string | null
          mensagem: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          alunos_destino?: string[] | null
          autor_id: string
          created_at?: string
          id?: string
          imagem_url?: string | null
          mensagem: string
          titulo: string
        }
        Update: {
          alunos_destino?: string[] | null
          autor_id?: string
          created_at?: string
          id?: string
          imagem_url?: string | null
          mensagem?: string
          titulo?: string
        }
        Relationships: []
      }
      avisos_lidos: {
        Row: {
          aviso_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aviso_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          aviso_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_lidos_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "avisos"
            referencedColumns: ["id"]
          },
        ]
      }
      colonia_config: {
        Row: {
          ativo: boolean
          banner_data: string
          banner_frase: string
          banner_titulo: string
          compra_aviso: string
          compra_subtitulo: string
          compra_titulo: string
          id: number
          link_normal_1: string
          link_normal_10: string
          link_normal_5: string
          link_promo_1: string
          link_promo_10: string
          link_promo_5: string
          normal_1: number
          normal_10: number
          normal_5: number
          promo_1: number
          promo_10: number
          promo_5: number
          promo_ate: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          banner_data?: string
          banner_frase?: string
          banner_titulo?: string
          compra_aviso?: string
          compra_subtitulo?: string
          compra_titulo?: string
          id?: number
          link_normal_1?: string
          link_normal_10?: string
          link_normal_5?: string
          link_promo_1?: string
          link_promo_10?: string
          link_promo_5?: string
          normal_1?: number
          normal_10?: number
          normal_5?: number
          promo_1?: number
          promo_10?: number
          promo_5?: number
          promo_ate?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          banner_data?: string
          banner_frase?: string
          banner_titulo?: string
          compra_aviso?: string
          compra_subtitulo?: string
          compra_titulo?: string
          id?: number
          link_normal_1?: string
          link_normal_10?: string
          link_normal_5?: string
          link_promo_1?: string
          link_promo_10?: string
          link_promo_5?: string
          normal_1?: number
          normal_10?: number
          normal_5?: number
          promo_1?: number
          promo_10?: number
          promo_5?: number
          promo_ate?: string
          updated_at?: string
        }
        Relationships: []
      }
      colonia_pedidos: {
        Row: {
          comprovante: string | null
          created_at: string
          dias: string[]
          forma: string
          id: string
          nome_crianca: string
          nome_responsavel: string
          quantidade: number
          status: string
          telefone: string
          token_hash: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          comprovante?: string | null
          created_at?: string
          dias: string[]
          forma: string
          id?: string
          nome_crianca: string
          nome_responsavel: string
          quantidade: number
          status?: string
          telefone: string
          token_hash: string
          valor: number
        }
        Update: {
          comprovante?: string | null
          created_at?: string
          dias?: string[]
          forma?: string
          id?: string
          nome_crianca?: string
          nome_responsavel?: string
          quantidade?: number
          status?: string
          telefone?: string
          token_hash?: string
          valor?: number
        }
        Relationships: []
      }
      documentos: {
        Row: {
          aluno_id: string | null
          caminho: string
          created_at: string
          enviado_por_professor: boolean
          id: string
          liberado: boolean
          liberado_em: string | null
          nome_arquivo: string
          oculto_responsavel: boolean
          pagamento_conferido_em: string | null
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          caminho: string
          created_at?: string
          enviado_por_professor?: boolean
          id?: string
          liberado?: boolean
          liberado_em?: string | null
          nome_arquivo: string
          oculto_responsavel?: boolean
          pagamento_conferido_em?: string | null
          tipo?: string
          user_id: string
        }
        Update: {
          aluno_id?: string | null
          caminho?: string
          created_at?: string
          enviado_por_professor?: boolean
          id?: string
          liberado?: boolean
          liberado_em?: string | null
          nome_arquivo?: string
          oculto_responsavel?: boolean
          pagamento_conferido_em?: string | null
          tipo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      fichas: {
        Row: {
          aluno_id: string | null
          created_at: string
          dados: NonNullable<Json>
          enviado_em: string | null
          id: string
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          created_at?: string
          dados?: NonNullable<Json>
          enviado_em?: string | null
          id?: string
          tipo?: string
          user_id: string
        }
        Update: {
          aluno_id?: string | null
          created_at?: string
          dados?: NonNullable<Json>
          enviado_em?: string | null
          id?: string
          tipo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fichas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      gosmao_partidas: {
        Row: {
          aluno_id: string
          finalizada_em: string | null
          id: string
          iniciada_em: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          finalizada_em?: string | null
          id?: string
          iniciada_em?: string
          user_id: string
        }
        Update: {
          aluno_id?: string
          finalizada_em?: string | null
          id?: string
          iniciada_em?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gosmao_partidas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      gosmao_recordes: {
        Row: {
          aluno_id: string
          atualizado_em: string
          danos: number
          pontos: number
          segundos: number
          user_id: string
          venceu: boolean
          vidas: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          atualizado_em?: string
          danos: number
          pontos: number
          segundos: number
          user_id: string
          venceu: boolean
          vidas: number
        }
        Update: {
          aluno_id?: string
          atualizado_em?: string
          danos?: number
          pontos?: number
          segundos?: number
          user_id?: string
          venceu?: boolean
          vidas?: number
        }
        Relationships: [
          {
            foreignKeyName: "gosmao_recordes_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: true
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      lembretes_vencimento: {
        Row: {
          aluno_id: string
          enviado_em: string
          referencia: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          enviado_em?: string
          referencia: string
          tipo: string
        }
        Update: {
          aluno_id?: string
          enviado_em?: string
          referencia?: string
          tipo?: string
        }
        Relationships: []
      }
      mensalidades: {
        Row: {
          aluno_id: string
          ativo: boolean
          ausente: boolean
          created_at: string
          forma: string | null
          id: string
          pago: boolean
          pago_em: string | null
          referencia: string
          updated_at: string
          user_id: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          ativo?: boolean
          ausente?: boolean
          created_at?: string
          forma?: string | null
          id?: string
          pago?: boolean
          pago_em?: string | null
          referencia: string
          updated_at?: string
          user_id: string
          valor?: number | null
        }
        Update: {
          aluno_id?: string
          ativo?: boolean
          ausente?: boolean
          created_at?: string
          forma?: string | null
          id?: string
          pago?: boolean
          pago_em?: string | null
          referencia?: string
          updated_at?: string
          user_id?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mensalidades_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      midias_app: {
        Row: {
          ativo: boolean
          caminho: string
          com_som: boolean
          created_at: string
          descricao: string | null
          fim: number | null
          grupo: string
          id: string
          inicio: number
          ordem: number
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          caminho: string
          com_som?: boolean
          created_at?: string
          descricao?: string | null
          fim?: number | null
          grupo: string
          id?: string
          inicio?: number
          ordem?: number
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          caminho?: string
          com_som?: boolean
          created_at?: string
          descricao?: string | null
          fim?: number | null
          grupo?: string
          id?: string
          inicio?: number
          ordem?: number
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      parceiros_ct: {
        Row: {
          ativo: boolean
          id: string
          instagram: string
          logo_url: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          id?: string
          instagram?: string
          logo_url?: string
          nome?: string
          ordem?: number
        }
        Update: {
          ativo?: boolean
          id?: string
          instagram?: string
          logo_url?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
      }
      parceiros_ct_beneficios: {
        Row: {
          beneficio: string
          categoria: string
          condicoes: string
          cupom: string
          desconto: string
          descricao: string
          id: string
          imagem_url: string
          telefone: string
        }
        ComputedFields: never
        Insert: {
          beneficio?: string
          categoria?: string
          condicoes?: string
          cupom?: string
          desconto?: string
          descricao?: string
          id: string
          imagem_url?: string
          telefone?: string
        }
        Update: {
          beneficio?: string
          categoria?: string
          condicoes?: string
          cupom?: string
          desconto?: string
          descricao?: string
          id?: string
          imagem_url?: string
          telefone?: string
        }
        Relationships: [
          {
            foreignKeyName: "parceiros_ct_beneficios_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "parceiros_ct"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiros_ct_config: {
        Row: {
          banner_publico: string
          banner_responsavel: string
          id: number
          introducao: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          banner_publico?: string
          banner_responsavel?: string
          id?: number
          introducao?: string
          titulo?: string
        }
        Update: {
          banner_publico?: string
          banner_responsavel?: string
          id?: number
          introducao?: string
          titulo?: string
        }
        Relationships: []
      }
      pedidos_loja: {
        Row: {
          created_at: string
          id: string
          nome: string
          produto_id: string | null
          produto_nome: string
          quantidade: number
          status: string
          tamanho: string | null
          telefone: string | null
          updated_at: string
          user_id: string | null
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
          produto_id?: string | null
          produto_nome: string
          quantidade?: number
          status?: string
          tamanho?: string | null
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
          valor_total?: number
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          produto_id?: string | null
          produto_nome?: string
          quantidade?: number
          status?: string
          tamanho?: string | null
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
          valor_total?: number
        }
        Relationships: []
      }
      perfis: {
        Row: {
          aceite_imagem: boolean
          aceite_imagem_em: string | null
          aprovado: boolean
          aprovado_em: string | null
          bloqueado_em: string | null
          cpf: string | null
          created_at: string
          documentos_fisicos: boolean
          endereco: string | null
          id: string
          nascimento: string | null
          nome_responsavel: string
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aceite_imagem?: boolean
          aceite_imagem_em?: string | null
          aprovado?: boolean
          aprovado_em?: string | null
          bloqueado_em?: string | null
          cpf?: string | null
          created_at?: string
          documentos_fisicos?: boolean
          endereco?: string | null
          id: string
          nascimento?: string | null
          nome_responsavel?: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          aceite_imagem?: boolean
          aceite_imagem_em?: string | null
          aprovado?: boolean
          aprovado_em?: string | null
          bloqueado_em?: string | null
          cpf?: string | null
          created_at?: string
          documentos_fisicos?: boolean
          endereco?: string | null
          id?: string
          nascimento?: string | null
          nome_responsavel?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      presencas: {
        Row: {
          aluno_id: string
          created_at: string
          dia: string
          id: string
          professor_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          created_at?: string
          dia: string
          id?: string
          professor_id?: string | null
          user_id: string
        }
        Update: {
          aluno_id?: string
          created_at?: string
          dia?: string
          id?: string
          professor_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presencas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          imagem_url: string | null
          link_pagamento: string | null
          nome: string
          ordem: number
          pede_tamanho: boolean
          preco: number
          tamanhos: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          link_pagamento?: string | null
          nome: string
          ordem?: number
          pede_tamanho?: boolean
          preco?: number
          tamanhos?: string[]
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          link_pagamento?: string | null
          nome?: string
          ordem?: number
          pede_tamanho?: boolean
          preco?: number
          tamanhos?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      push_aparelhos: {
        Row: {
          created_at: string
          id: string
          sid: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          sid: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          sid?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_inscricoes: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ranking_jogo: {
        Row: {
          apelido: string
          created_at: string
          fase: number
          id: string
          pontos: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          apelido: string
          created_at?: string
          fase?: number
          id?: string
          pontos?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          apelido?: string
          created_at?: string
          fase?: number
          id?: string
          pontos?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recesso_aceites: {
        Row: {
          aceito_em: string
          assinatura_id: string
          documento_aditivo_id: string
          documento_original_id: string
          id: string
          user_id: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string
          assinatura_id: string
          documento_aditivo_id: string
          documento_original_id: string
          id?: string
          user_id: string
          versao: string
        }
        Update: {
          aceito_em?: string
          assinatura_id?: string
          documento_aditivo_id?: string
          documento_original_id?: string
          id?: string
          user_id?: string
          versao?: string
        }
        Relationships: [
          {
            foreignKeyName: "recesso_aceites_assinatura_id_fkey"
            columns: ["assinatura_id"]
            isOneToOne: false
            referencedRelation: "assinaturas_eletronicas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recesso_aceites_documento_aditivo_id_fkey"
            columns: ["documento_aditivo_id"]
            isOneToOne: false
            referencedRelation: "documentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recesso_aceites_documento_original_id_fkey"
            columns: ["documento_original_id"]
            isOneToOne: false
            referencedRelation: "documentos"
            referencedColumns: ["id"]
          },
        ]
      }
      recesso_desafios: {
        Row: {
          challenge: string
          created_at: string
          id: string
          origin: string
          rp_id: string
          usado_em: string | null
          user_id: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          challenge: string
          created_at?: string
          id?: string
          origin: string
          rp_id: string
          usado_em?: string | null
          user_id: string
          versao: string
        }
        Update: {
          challenge?: string
          created_at?: string
          id?: string
          origin?: string
          rp_id?: string
          usado_em?: string | null
          user_id?: string
          versao?: string
        }
        Relationships: []
      }
      renovacoes_contrato: {
        Row: {
          aceita_em: string | null
          aluno_id: string | null
          assinatura_id: string | null
          created_at: string
          criado_por: string | null
          documento_id: string | null
          ficha_id: string
          fim: string
          forma: string
          id: string
          inicio: string
          plano: string
          status: string
          user_id: string
          valor_total: number | null
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          aceita_em?: string | null
          aluno_id?: string | null
          assinatura_id?: string | null
          created_at?: string
          criado_por?: string | null
          documento_id?: string | null
          ficha_id: string
          fim: string
          forma: string
          id?: string
          inicio: string
          plano: string
          status?: string
          user_id: string
          valor_total?: number | null
          vencimento: string
        }
        Update: {
          aceita_em?: string | null
          aluno_id?: string | null
          assinatura_id?: string | null
          created_at?: string
          criado_por?: string | null
          documento_id?: string | null
          ficha_id?: string
          fim?: string
          forma?: string
          id?: string
          inicio?: string
          plano?: string
          status?: string
          user_id?: string
          valor_total?: number | null
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "renovacoes_contrato_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "renovacoes_contrato_ficha_id_fkey"
            columns: ["ficha_id"]
            isOneToOne: false
            referencedRelation: "fichas"
            referencedColumns: ["id"]
          },
        ]
      }
      textos_app: {
        Row: {
          chave: string
          created_at: string
          updated_at: string
          valor: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string
          updated_at?: string
          valor?: string
        }
        Update: {
          chave?: string
          created_at?: string
          updated_at?: string
          valor?: string
        }
        Relationships: []
      }
      tokens_push: {
        Row: {
          created_at: string
          id: string
          plataforma: string | null
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          plataforma?: string | null
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          plataforma?: string | null
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      turmas_app: {
        Row: {
          created_at: string
          dias: string
          horario: string
          id: string
          idade: string
          ordem: number
          turma: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dias?: string
          horario?: string
          id?: string
          idade?: string
          ordem?: number
          turma?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dias?: string
          horario?: string
          id?: string
          idade?: string
          ordem?: number
          turma?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      ranking_publico: {
        Row: {
          apelido: string | null
          fase: number | null
          pontos: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          apelido?: string | null
          fase?: number | null
          pontos?: number | null
          updated_at?: string | null
        }
        Update: {
          apelido?: string | null
          fase?: number | null
          pontos?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      adm_definir_acesso: {
        Args: {
          _liberar: boolean
          _papel: Database["public"]["Enums"]["app_role"]
          _senha?: string
          _user_id: string
        }
        Returns: Json
      }
      adm_definir_aprovacao: {
        Args: {
          _aprovado: boolean
          _fisico?: boolean
          _senha?: string
          _user_id: string
        }
        Returns: Json
      }
      adm_editar_contrato: {
        Args: { _dados: Json; _ficha_id: string }
        Returns: Json
      }
      adm_excluir_conta: {
        Args: { _senha: string; _user_id: string }
        Returns: Json
      }
      adm_listar_acessos: {
        Args: Record<PropertyKey, never>
        Returns: {
          adm: boolean
          aprovado: boolean
          bloqueado_em: string
          criado_em: string
          documentos_fisicos: boolean
          email: string
          id: string
          nome: string
          professor: boolean
          telefone: string
        }[]
      }
      adm_listar_contratos: {
        Args: Record<PropertyKey, never>
        Returns: {
          aluno: string
          aluno_id: string
          created_at: string
          dados: Json
          id: string
          responsavel: string
          user_id: string
        }[]
      }
      colonia_concluir_pedido: {
        Args: { _id: string; _token: string }
        Returns: string
      }
      colonia_criar_pedido: {
        Args: {
          _dias: string[]
          _forma: string
          _mime?: string
          _nome_crianca: string
          _nome_responsavel: string
          _quantidade: number
          _telefone: string
        }
        Returns: Json
      }
      colonia_financeiro_adm: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      colonia_participantes: {
        Args: Record<PropertyKey, never>
        Returns: {
          dias: string[]
          id: string
          nome_crianca: string
          nome_responsavel: string
          telefone: string
        }[]
      }
      colonia_upload_permitido: { Args: { _nome: string }; Returns: boolean }
      conquista_comportamento: { Args: { _criterio: string }; Returns: string }
      conquista_desempenho: { Args: { _criterio: string }; Returns: string }
      cor_da_nota: { Args: { _nota: number }; Returns: string }
      cpf_disponivel: { Args: { _cpf: string }; Returns: boolean }
      cron_token_valido: { Args: { _token: string }; Returns: boolean }
      gosmao_finalizar: {
        Args: {
          p_danos: number
          p_partida: string
          p_segundos: number
          p_venceu: boolean
          p_vidas: number
        }
        Returns: number
      }
      gosmao_iniciar: { Args: { p_aluno: string }; Returns: string }
      gosmao_ranking: {
        Args: Record<PropertyKey, never>
        Returns: {
          aluno_id: string
          meu: boolean
          nome: string
          pontos: number
          venceu: boolean
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      media_das_notas: { Args: { _notas: Json }; Returns: number }
      mensalidade_marcar_ausencia: {
        Args: { _aluno_id: string; _ausente: boolean; _referencia: string }
        Returns: Json
      }
      prof_criar_aluno: {
        Args: {
          _fisico?: boolean
          _forma?: string
          _idade?: number
          _nascimento?: string
          _nome: string
          _plano?: string
          _user_id: string
          _vencimento?: string
        }
        Returns: Json
      }
      publicar_avaliacoes_do_mes: {
        Args: { _referencia?: string }
        Returns: Json
      }
      ranking_super: {
        Args: Record<PropertyKey, never>
        Returns: {
          aluno: string
          grupo: string
          meu: boolean
          modalidade: string
          valor: number
        }[]
      }
      recesso_arquivar: {
        Args: {
          _agente: string
          _arquivos: Json
          _credencial: string
          _desafio: string
          _email: string
          _ip: string
          _nome: string
          _user_id: string
        }
        Returns: undefined
      }
      recesso_iniciar: {
        Args: { _origin: string }
        Returns: {
          challenge: string
          id: string
          rp_id: string
        }[]
      }
      recesso_registrar: {
        Args: {
          _agente: string
          _arquivos: Json
          _credencial: string
          _desafio: string
          _ip: string
        }
        Returns: undefined
      }
      renovacao_aplicar_direta: {
        Args: {
          _ficha_id: string
          _fim: string
          _forma: string
          _inicio: string
          _plano: string
          _vencimento: string
        }
        Returns: Json
      }
      renovacao_iniciar: {
        Args: { _origin: string; _renovacao: string }
        Returns: {
          challenge: string
          id: string
          rp_id: string
        }[]
      }
      renovacao_registrar: {
        Args: {
          _agente: string
          _caminho: string
          _credencial: string
          _desafio: string
          _hash: string
          _nome_arquivo: string
        }
        Returns: undefined
      }
      rotulo_criterio: { Args: { _chave: string }; Returns: string }
      salvar_parceiro_ct: { Args: { dados: Json }; Returns: string }
      valor_do_plano: { Args: { _texto: string }; Returns: number }
      vincular_alunos_dos_contratos: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
    }
    Enums: {
      app_role: "professor" | "responsavel" | "adm"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["professor", "responsavel", "adm"],
    },
  },
} as const
