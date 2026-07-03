export interface OSRecognitionResult {
  success: boolean;
  numero_os?: string;
  cliente?: string;
  endereco?: string;
  servicos_identificados?: string[];
  observacoes?: string;
  confidence: number;
  raw_response?: string;
  error?: string;
}

export interface AIProvider {
  name: string;
  analyzeImage: (imageBase64: string, prompt: string) => Promise<string>;
}

const OPENAI_SYSTEM_PROMPT = `Você é um assistente de reconhecimento de ordens de serviço. 
Analise a imagem de uma ordem de serviço e extraia as seguintes informações:
- Número da OS
- Nome do cliente
- Endereço
- Serviços listados
- Observações

Responda em formato JSON válido com:
{
  "numero_os": "...",
  "cliente": "...",
  "endereco": "...",
  "servicos_identificados": ["..."],
  "observacoes": "...",
  "confidence": 0.0-1.0
}`;

const getAIConfig = () => {
  return {
    provider: localStorage.getItem('AI_PROVIDER') || 'openai',
    apiKey: localStorage.getItem('AI_API_KEY') || '',
    model: localStorage.getItem('AI_MODEL') || 'gpt-4o-mini',
  };
};

const isAIConfigured = () => {
  const config = getAIConfig();
  return !!(config.provider && config.apiKey);
};

const setAIConfig = (provider: string, apiKey: string, model?: string) => {
  localStorage.setItem('AI_PROVIDER', provider);
  localStorage.setItem('AI_API_KEY', apiKey);
  if (model) {
    localStorage.setItem('AI_MODEL', model);
  }
};

const analyzeWithOpenAI = async (imageBase64: string, apiKey: string, model: string): Promise<string> => {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: OPENAI_SYSTEM_PROMPT,
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analise esta imagem de ordem de serviço e extraia as informações em JSON.',
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
      max_tokens: 1000,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${error}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
};

const analyzeWithAnthropic = async (imageBase64: string, apiKey: string, model: string): Promise<string> => {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: model || 'claude-3-haiku-20240307',
      max_tokens: 1024,
      system: OPENAI_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/jpeg',
                data: imageBase64,
              },
            },
            {
              type: 'text',
              text: 'Analise esta imagem de ordem de serviço e extraia as informações em JSON.',
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Anthropic API error: ${error}`);
  }

  const data = await response.json();
  return data.content[0].text;
};

export const aiService = {
  getConfig: getAIConfig,
  setConfig: setAIConfig,
  isConfigured: isAIConfigured,

  async analyzeOSImage(imageBase64: string): Promise<OSRecognitionResult> {
    if (!isAIConfigured()) {
      return {
        success: false,
        confidence: 0,
        error: 'IA não configurada. Configure em Configurações → IA.',
      };
    }

    const config = getAIConfig();
    
    try {
      let rawResponse: string;

      if (config.provider === 'openai') {
        rawResponse = await analyzeWithOpenAI(imageBase64, config.apiKey, config.model);
      } else if (config.provider === 'anthropic') {
        rawResponse = await analyzeWithAnthropic(imageBase64, config.apiKey, config.model);
      } else {
        throw new Error(`Provedor de IA não suportado: ${config.provider}`);
      }

      const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return {
          success: false,
          confidence: 0,
          raw_response: rawResponse,
          error: 'Não foi possível extrair JSON da resposta',
        };
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        success: true,
        numero_os: parsed.numero_os,
        cliente: parsed.cliente,
        endereco: parsed.endereco,
        servicos_identificados: parsed.servicos_identificados,
        observacoes: parsed.observacoes,
        confidence: parsed.confidence || 0.8,
        raw_response: rawResponse,
      };
    } catch (error) {
      return {
        success: false,
        confidence: 0,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
      };
    }
  },

  generateServiceListMessage: (servicos: { nome_servico: string; codigo_servico?: string }[]): string => {
    let message = 'Identifiquei os seguintes serviços na OS:\n\n';
    
    servicos.forEach((servico, index) => {
      const codigo = servico.codigo_servico ? `[${servico.codigo_servico}] ` : '';
      message += `${index + 1}. ${codigo}${servico.nome_servico}\n`;
    });

    message += '\nConfirme se estes serviços estão corretos ou informe as correções.';
    return message;
  },
};
