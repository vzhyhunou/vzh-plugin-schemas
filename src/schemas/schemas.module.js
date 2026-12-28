import { Module } from '@nestjs/common';

import { SchemasController } from './schemas.controller';
import { SchemasService } from './schemas.service';
import { SchemasInitializer } from './schemas.initializer';

@Module({
  controllers: [SchemasController],
  providers: [
    {
      provide: 'SCHEMAS_SERVICE',
      useClass: SchemasService,
    },
    SchemasInitializer
  ]
})
export default class SchemasModule {}
