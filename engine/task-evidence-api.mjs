export function createTaskEvidenceApi({ service, json, onReview }) {
  return {
    list: async res => json(res, 200, await service.listAsync()),
    get: async (res, id) => json(res, 200, await service.getAsync(id)),
    async review(res, id, body) {
      const result = await (service.reviewAsync || service.review)(id, body);
      try { await onReview?.(); }
      catch { result.evolutionError = '策略复核失败，请稍后在进化面板重试；验收记录已经保存'; }
      return json(res, 200, result);
    },
  };
}
