import './base.repository';

export default {
  findField(...fields) {
    return this.find({
      loadEagerRelations: false,
      select: {
        id: true,
        ...Object.fromEntries(fields.map((field) => [field, true]))
      }
    });
  }
};
