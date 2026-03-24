const { z } = require('zod');

const StudentListQuerySchema = z.object({
  body: z.record(z.unknown()).optional(),
  query: z.object({
    name: z.string().optional(),
    class: z.string().optional(),
    section: z.string().optional(),
    roll: z.string().optional()
  }),
  params: z.record(z.unknown()).optional()
});

const studentBodyBase = {
  name: z.string().min(1, 'Name is required'),
  gender: z.string().min(1, 'Gender is required'),
  phone: z.string().min(1, 'Phone is required'),
  email: z.string().min(1, 'Email is required').email('Invalid email'),
  dob: z.union([z.string(), z.coerce.date()]),
  currentAddress: z.string().min(1, 'Current address is required'),
  permanentAddress: z.string().min(1, 'Permanent address is required'),
  fatherName: z.string().min(1, 'Father name is required'),
  fatherPhone: z.string().optional(),
  motherName: z.string().optional(),
  motherPhone: z.string().optional(),
  guardianName: z.string().min(1, 'Guardian name is required'),
  guardianPhone: z.string().min(1, 'Guardian phone is required'),
  relationOfGuardian: z.string().min(1, 'Relation of guardian is required'),
  class: z.string().min(1, 'Class is required'),
  section: z.string(),
  roll: z.union([z.string(), z.number()]),
  admissionDate: z.union([z.string(), z.coerce.date()]),
  systemAccess: z.boolean().optional()
};

const StudentCreateSchema = z.object({
  body: z.object(studentBodyBase),
  query: z.record(z.unknown()).optional(),
  params: z.record(z.unknown()).optional()
});

const StudentUpdateSchema = z.object({
  body: z.object({
    ...studentBodyBase,
    systemAccess: z.boolean()
  }),
  query: z.record(z.unknown()).optional(),
  params: z.object({
    id: z.coerce.number().int().positive('Invalid student id')
  })
});

const StudentIdParamSchema = z.object({
  body: z.record(z.unknown()).optional(),
  query: z.record(z.unknown()).optional(),
  params: z.object({
    id: z.coerce.number().int().positive('Invalid student id')
  })
});

const StudentStatusSchema = z.object({
  body: z.object({
    status: z.boolean({
      required_error: 'status is required',
      invalid_type_error: 'status must be a boolean'
    })
  }),
  query: z.record(z.unknown()).optional(),
  params: z.object({
    id: z.coerce.number().int().positive('Invalid student id')
  })
});

module.exports = {
  StudentListQuerySchema,
  StudentCreateSchema,
  StudentUpdateSchema,
  StudentIdParamSchema,
  StudentStatusSchema
};
