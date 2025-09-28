import React, { useState } from 'react';
import ContractForm from './ContractForm';
import { createContract } from '../../utils';

const CreateContractContainer: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);

  const handleCreateContract = async (data: any) => {
    setIsLoading(true);
    try {
      const result = await createContract(data);
      // Traitez le résultat (affichage, navigation, etc.)
      alert('Contrat créé avec succès !');
    } catch (error) {
      alert('Erreur lors de la création du contrat');
    } finally {
      setIsLoading(false);
    }
  };

  return <ContractForm onSubmit={handleCreateContract} isLoading={isLoading} />;
};

export default CreateContractContainer;
