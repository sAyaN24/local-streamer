import { request, requestBlob } from './client.js'

export function listRooms() {
  return request('/rooms')
}

export function getViewerToken(roomId, { identity, name } = {}) {
  return request(`/rooms/${encodeURIComponent(roomId)}/token`, { params: { identity, name } })
}

export function getAnnotationHistory(roomId) {
  return request(`/rooms/${encodeURIComponent(roomId)}/annotations`)
}

export function getRoomThumbnail(roomId, token) {
  return requestBlob(`/rooms/${encodeURIComponent(roomId)}/thumbnail`, { token })
}
