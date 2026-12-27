import { Dependencies } from '@nestjs/common';
import { NotFoundException, ConflictException } from './schemas.exception';

const SCHEMA = 'schema';

@Dependencies('DATASOURCE_SERVICE')
export class SchemasService {
  constructor(dataSourceService) {
    this.dataSourceService = dataSourceService;
  }

  async save(resource, item) {
    if (resource === SCHEMA) {
      const entities = this.entities(item);
      await this.dataSourceService.save(entities);
    }
    const repository = this.getRepository(resource);
    return await repository.save(item);
  }

  async verifyEntities(item) {
    const others = Object.entries(await this.findEntities())
      .filter(([key]) => key !== item.id)
      // eslint-disable-next-line no-unused-vars
      .flatMap(([_, value]) => value);
    const current = this.entities(item).map(({ name }) => name);
    if (current.some((name) => others.includes(name))) {
      throw new ConflictException();
    }
  }

  async create(resource, item) {
    const repository = this.getRepository(resource);
    const id = repository.getId(item);
    if (id) {
      const databaseItem = await repository.findById(id);
      if (databaseItem) {
        throw new ConflictException();
      }
    }
    if (resource === SCHEMA) {
      await this.verifyEntities(item);
    }
    return await this.save(resource, item);
  }

  async update(resource, item) {
    const repository = this.getRepository(resource);
    const id = repository.getId(item);
    const databaseItem = await repository.findById(id);
    if (!databaseItem) {
      throw new NotFoundException();
    }
    if (resource === SCHEMA) {
      await this.verifyEntities(item);
      const entities = this.entities(databaseItem);
      await this.dataSourceService.remove(entities);
    }
    return await this.save(resource, item);
  }

  async removeById(resource, id) {
    const repository = this.getRepository(resource);
    const item = await repository.findById(id);
    if (!item) {
      throw new NotFoundException();
    }
    if (resource === SCHEMA) {
      const entities = this.entities(item);
      await this.dataSourceService.remove(entities);
    }
    return await repository.remove(item);
  }

  async removeByIdIn(resource, ids) {
    const repository = this.getRepository(resource);
    const items = await repository.findByIdIn(ids);
    if (ids.length > items.length) {
      throw new NotFoundException();
    }
    if (resource === SCHEMA) {
      const entities = this.entities(items);
      await this.dataSourceService.remove(entities);
    }
    return await repository.remove(items);
  }

  async findAll(resource, { page, size, sort, ...rest }) {
    const repository = this.getRepository(resource);
    let [content, totalElements] = await repository.findAndCount({
      where: rest,
      skip: page * size,
      take: size,
      order: sort
    });
    return {
      content,
      page: {
        totalElements
      }
    };
  }

  async findColumns() {
    const repository = this.getRepository(SCHEMA);
    const schemas = await repository.find({
      loadEagerRelations: false,
      select: {
        id: true,
        entities: true
      }
    });
    return Object.fromEntries(
      schemas.map(({ id, ...rest }) => [
        id,
        Object.keys(this.entities(rest).find(({ name }) => name === id).columns)
      ])
    );
  }

  async findEntities() {
    const repository = this.getRepository(SCHEMA);
    const schemas = await repository.find({
      loadEagerRelations: false,
      select: {
        id: true,
        entities: true
      }
    });
    return Object.fromEntries(
      schemas.map(({ id, ...rest }) => [
        id,
        this.entities(rest).map(({ name }) => name)
      ])
    );
  }

  async findById(resource, id) {
    const repository = this.getRepository(resource);
    let item = await repository.findById(id);
    if (!item) {
      throw new NotFoundException();
    }
    return item;
  }

  async findByIdIn(resource, ids) {
    const repository = this.getRepository(resource);
    return await repository.findByIdIn(ids);
  }

  entities(item) {
    const list = Array.isArray(item) ? item : [item];
    return list.flatMap(({ entities }) =>
      entities.map((e) => new Function(`return ${e}`)())
    );
  }

  getRepository(resource) {
    const repository = this.dataSourceService.getRepository(resource);
    if (!repository) {
      throw new NotFoundException();
    }
    return repository;
  }
}
