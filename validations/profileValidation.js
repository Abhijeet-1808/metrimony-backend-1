const Joi = require('joi');

exports.validateProfileUpdate = (data) => {
    const schema = Joi.object({
        name: Joi.string().min(3).required(),
        city: Joi.string().required(),
        maritalStatus: Joi.string().valid('single', 'divorced', 'widowed').required(),
        diet: Joi.string().valid('vegetarian', 'non-vegetarian', 'eggetarian'),
        height: Joi.number().min(100).max(250).required(),
        subCommunity: Joi.string().optional(),
    });
    const { error } = schema.validate(data);
    if (error) throw new Error(error.details[0].message);
};
