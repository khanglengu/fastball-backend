import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { User } from '../../generated/prisma/browser';

@Injectable()
export class UsersService {
  constructor(
    private prismaService: PrismaService,
    private authService: AuthService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const hashedPassword = await this.authService.hashPassword(
      createUserDto.password,
    );
    return this.prismaService.user.create({
      data: {
        username: createUserDto.username,
        displayName: createUserDto.displayName,
        hashed_password: hashedPassword,
      },
    });
  }

  findAll(): Promise<User[]> {
    return this.prismaService.user.findMany();
  }

  async findOne(id: string): Promise<User> {
    return this.prismaService.user.findUniqueOrThrow({ where: { id } });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const data: Record<string, string> = {};
    if (updateUserDto.username) {
      data.username = updateUserDto.username;
    }
    if (updateUserDto.displayName) {
      data.displayName = updateUserDto.displayName;
    }
    if (updateUserDto.password) {
      data.hashed_password = await this.authService.hashPassword(
        updateUserDto.password,
      );
    }
    return this.prismaService.user.update({ where: { id }, data });
  }

  async remove(id: string): Promise<User> {
    return this.prismaService.user.delete({ where: { id } });
  }
}
