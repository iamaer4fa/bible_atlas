import { useEffect } from 'react';
import { useParams } from 'react-router-dom';

export function RelationshipMapPage() {
  const { slug } = useParams();
  useEffect(() => {}, [slug]);
  return null;
}
