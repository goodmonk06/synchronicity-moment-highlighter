import { Cluster, ClusterDetail } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function fetchClusters(params?: {
  limit?: number;
  offset?: number;
  minScore?: number;
}): Promise<{ clusters: Cluster[]; total: number }> {
  const queryParams = new URLSearchParams();
  if (params?.limit) queryParams.set('limit', params.limit.toString());
  if (params?.offset) queryParams.set('offset', params.offset.toString());
  if (params?.minScore !== undefined) queryParams.set('minScore', params.minScore.toString());

  const response = await fetch(`${API_URL}/api/clusters?${queryParams}`);

  if (!response.ok) {
    throw new Error('Failed to fetch clusters');
  }

  const data = await response.json();
  return data.data;
}

export async function fetchClusterDetail(id: string): Promise<ClusterDetail> {
  const response = await fetch(`${API_URL}/api/clusters/${id}`);

  if (!response.ok) {
    throw new Error('Failed to fetch cluster detail');
  }

  const data = await response.json();
  return data.data;
}

export async function triggerClustering(communityId: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/clustering/trigger`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ communityId })
  });

  if (!response.ok) {
    throw new Error('Failed to trigger clustering');
  }
}
