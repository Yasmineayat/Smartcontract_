// Simple mock hash function for demo purposes
export const mockHash = async (data: string): Promise<string> => {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

export const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

// Appel GET vers le backend pour récupérer les logs d'audit
export const fetchAuditLogs = async () => {
  const response = await fetch('http://localhost:3001/api/audit-logs');
  if (!response.ok) throw new Error('Erreur lors de la récupération des logs');
  return response.json();
};

// Appel POST pour créer un contrat via le backend
export const createContract = async (contractData: any) => {
  const response = await fetch('http://localhost:3001/api/contracts/form', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(contractData),
  });
  if (!response.ok) throw new Error('Erreur lors de la création du contrat');
  return response.json();
};

// Récupérer tous les contrats
export const fetchAllContracts = async () => {
  const response = await fetch('http://localhost:3001/api/contracts');
  if (!response.ok) throw new Error('Erreur lors de la récupération des contrats');
  return response.json();
};

// Récupérer un contrat spécifique par ID
export const fetchContractById = async (id: number) => {
  const response = await fetch(`http://localhost:3001/api/contracts/${id}`);
  if (!response.ok) throw new Error('Erreur lors de la récupération du contrat');
  return response.json();
};
